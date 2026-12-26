const { test } = require('node:test');
const assert = require('node:assert');
const upload = require('../backend/middleware/upload');

test('Cloudinary upload and delete requests (network mocked)', async t => {
  Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: 'k', CLOUDINARY_API_SECRET: 's' });
  const url = 'https://res.cloudinary.com/demo/image/upload/v1/connecthub/abc.jpg';
  const calls = [];
  t.mock.method(global, 'fetch', async (u, o) => { calls.push([u, o.body]); return { ok: true, json: async () => ({ secure_url: url }) }; });
  assert.equal(await upload.save({ buffer: Buffer.from('ffd8ff00', 'hex') }), url);
  await upload.remove(url);
  assert.match(calls[0][0], /demo\/image\/upload$/);
  assert.equal(calls[1][1].get('public_id'), 'connecthub/abc');
  assert.ok(calls[1][1].get('signature'));
});
