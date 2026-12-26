process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27099/connecthub_test';
process.env.JWT_SECRET = 'test-only-secret';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../backend/app');
const User = require('../backend/models/User');
const Follow = require('../backend/models/Follow');

let server, base;
before(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await mongoose.connection.dropDatabase(); // test database only
  await Promise.all([User.init(), Follow.init()]);
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api/auth`;
});
after(async () => { server.close(); await mongoose.disconnect(); });

const call = async (path, body, token) => {
  const res = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
};
const account = { name: 'Test User', username: 'tester', email: 't@example.com', password: 'secret123', confirmPassword: 'secret123' };

test('register, login and protected route', async () => {
  const reg = await call('/register', account);
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.password, undefined);
  const saved = await User.findOne().select('+password');
  assert.notEqual(saved.password, account.password);

  assert.equal((await call('/register', account)).status, 409);
  assert.equal((await call('/register', { ...account, username: 'x' })).status, 400);
  assert.equal((await call('/login', { identifier: 'tester', password: 'wrongpass' })).status, 401);
  assert.equal((await call('/login', { identifier: { $ne: null }, password: 'secret123' })).status, 400);

  const login = await call('/login', { identifier: 't@example.com', password: 'secret123' });
  assert.equal(login.status, 200);
  assert.equal((await call('/me', null, login.data.token)).data.user.username, 'tester');
  assert.equal((await call('/me')).status, 401);
  assert.equal((await call('/me', null, 'bad.token')).status, 401);
});

test('follow rules', async () => {
  const [a, b] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  await assert.rejects(Follow.create({ follower: a, following: a }));
  await Follow.create({ follower: a, following: b });
  await assert.rejects(Follow.create({ follower: a, following: b }), { code: 11000 });
});
