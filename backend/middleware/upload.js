const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const httpError = require('../utils/httpError');

const DIR = path.join(__dirname, '..', 'uploads');
const parser = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 10 } });

// The type comes from the file's own bytes, not from the client's name or MIME type.
function detect(b) {
  if (b.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg';
  if (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
}

const cloud = () => process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;
async function cloudinary(action, params, form) {
  const signed = { ...params, timestamp: Math.floor(Date.now() / 1000) };
  const base = Object.keys(signed).sort().map(k => `${k}=${signed[k]}`).join('&');
  for (const [k, v] of Object.entries(signed)) form.append(k, v);
  form.append('api_key', process.env.CLOUDINARY_API_KEY);
  form.append('signature', crypto.createHash('sha1').update(base + process.env.CLOUDINARY_API_SECRET).digest('hex'));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/${action}`, { method: 'POST', body: form });
  if (!res.ok) throw new Error(`Image storage failed (${res.status})`);
  return res.json();
}

exports.single = field => parser.single(field);
exports.save = async file => {
  if (!file) return '';
  const ext = detect(file.buffer);
  if (!ext) throw httpError(400, 'Only JPG, PNG or WEBP images are allowed');
  const name = `${crypto.randomUUID()}.${ext}`;
  if (cloud()) {
    const form = new FormData();
    form.append('file', new Blob([file.buffer]), name);
    return (await cloudinary('upload', { folder: 'connecthub' }, form)).secure_url;
  }
  await fs.writeFile(path.join(DIR, name), file.buffer);
  return `/uploads/${name}`;
};
exports.remove = async url => {
  if (!url) return;
  if (!url.startsWith('https://res.cloudinary.com/')) return fs.unlink(path.join(DIR, path.basename(url))).catch(() => {});
  const id = url.match(/(connecthub\/[^/.]+)\.\w+$/)?.[1];
  if (cloud() && id) await cloudinary('destroy', { public_id: id }, new FormData()).catch(err => console.error(err.message));
};
