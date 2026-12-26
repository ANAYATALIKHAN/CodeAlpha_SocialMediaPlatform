process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27099/connecthub_test';
process.env.JWT_SECRET = 'test-only-secret';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../backend/app');
const upload = require('../backend/middleware/upload');

let server, base, a, b;
const call = async (method, path, who, body) => {
  const form = body instanceof FormData;
  const res = await fetch(base + path, {
    method,
    headers: { ...(!form && { 'Content-Type': 'application/json' }), ...(who && { Authorization: `Bearer ${who.token}` }) },
    body: form ? body : body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
};
const register = username => call('POST', '/auth/register', null, { name: username, username, email: `${username}@x.com`, password: 'secret123', confirmPassword: 'secret123' });
const file = (field, bytes) => { const f = new FormData(); f.append(field, new Blob([bytes]), 'a.png'); return f; };

before(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map(m => m.init()));
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
  a = await register('alice'); b = await register('bobby');
});
after(async () => { server.close(); await mongoose.disconnect(); });

test('profiles, search and follow', async () => {
  const id = b.user._id;
  assert.equal((await call('GET', '/users')).status, 401);
  assert.equal((await call('GET', '/users?q=bob', a)).users.length, 1);
  assert.equal((await call('GET', `/users/${id}`, a)).user.email, undefined);
  assert.equal((await call('POST', `/users/${id}/follow`, a)).followersCount, 1);
  assert.equal((await call('GET', `/users/${id}/followers`, a)).users.length, 1);
  assert.equal((await call('GET', `/users/${a.user._id}/following`, a)).users.length, 1);
  assert.equal((await call('POST', `/users/${id}/follow`, a)).followersCount, 0);
  assert.equal((await call('POST', `/users/${a.user._id}/follow`, a)).status, 400);
  assert.equal((await call('GET', '/users/bad-id', a)).status, 400);
  assert.equal((await call('PUT', '/users/profile', a, { bio: 'Hello' })).user.bio, 'Hello');
  assert.equal((await call('PUT', '/users/profile', a, { username: 'bobby' })).status, 409);
});

test('posts, likes, comments and ownership', async () => {
  assert.equal((await call('POST', '/posts', a, { content: ' ' })).status, 400);
  const { post } = await call('POST', '/posts', a, { content: 'First' });
  const url = `/posts/${post.id}`;
  assert.equal((await call('PUT', url, b, { content: 'x' })).status, 403);
  assert.equal((await call('DELETE', url, b)).status, 403);
  assert.equal((await call('PUT', url, a, { content: 'Edited' })).post.content, 'Edited');
  assert.equal((await call('POST', `${url}/like`, b)).likeCount, 1);
  assert.equal((await call('POST', `${url}/like`, b)).likeCount, 0);
  const { comment } = await call('POST', `${url}/comments`, b, { text: 'Nice' });
  assert.equal((await call('GET', `${url}/comments`, a)).comments.length, 1);
  assert.equal((await call('GET', '/posts', a)).posts[0].commentCount, 1);
  assert.equal((await call('GET', `/users/${a.user._id}/posts`, b)).posts.length, 1);
  assert.equal((await call('DELETE', `/comments/${comment._id}`, a)).status, 403);
  assert.equal((await call('DELETE', `/comments/${comment._id}`, b)).status, 200);
  assert.equal((await call('DELETE', url, a)).status, 200);
  assert.equal((await call('GET', url, a)).status, 404);
});

test('image uploads are validated', async () => {
  assert.equal((await call('POST', '/posts', a, file('image', 'not an image'))).status, 400);
  assert.equal((await call('POST', '/posts', a, file('image', Buffer.alloc(3e6)))).status, 400);
  const png = Buffer.from('89504e470d0a1a0a00', 'hex');
  const res = await call('POST', '/posts', a, file('image', png));
  assert.equal(res.status, 201);
  await upload.remove(res.post.image);
});
