const User = require('../models/User');
const Post = require('../models/Post');
const Follow = require('../models/Follow');
const upload = require('../middleware/upload');
const present = require('../utils/present');
const { page } = require('../utils/query');
const httpError = require('../utils/httpError');

const find = async id => {
  const user = await User.findById(id);
  if (!user) throw httpError(404, 'User not found');
  return user;
};

exports.list = async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : '';
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const { limit, skip } = page(req.query);
  const users = await User.find(q ? { $or: [{ name: rx }, { username: rx }] } : {}).sort({ createdAt: -1 }).skip(skip).limit(limit);
  res.json({ users: await Promise.all(users.map(u => present.user(u, req.user._id))) });
};

exports.get = async (req, res) => res.json({ user: await present.user(await find(req.params.id), req.user._id) });

exports.update = async (req, res) => {
  const { name, username, bio } = req.body || {};
  const user = req.user;
  for (const [key, value] of Object.entries({ name, username, bio })) {
    if (value === undefined) continue;
    if (typeof value !== 'string') throw httpError(400, 'Invalid input');
    user[key] = value.trim();
  }
  await user.validate(['name', 'username', 'bio']);
  const old = user.profilePicture;
  const image = await upload.save(req.file);
  if (image) user.profilePicture = image;
  try { await user.save(); } catch (err) { await upload.remove(image); throw err; }
  if (image) await upload.remove(old);
  res.json({ user: await present.user(user, user._id) });
};

exports.posts = async (req, res) => {
  const user = await find(req.params.id);
  const { limit, skip } = page(req.query);
  const docs = await Post.find({ user: user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', present.AUTHOR);
  res.json({ posts: await present.posts(docs, req.user._id) });
};

exports.toggleFollow = async (req, res) => {
  const target = await find(req.params.id);
  if (target._id.equals(req.user._id)) throw httpError(400, 'You cannot follow yourself');
  const pair = { follower: req.user._id, following: target._id };
  const { deletedCount } = await Follow.deleteOne(pair);
  if (!deletedCount) await Follow.create(pair).catch(err => { if (err.code !== 11000) throw err; });
  res.json({ following: !deletedCount, followersCount: await Follow.countDocuments({ following: target._id }) });
};

// "followers" lists who follows the user; "following" lists whom the user follows.
const relation = (match, field) => async (req, res) => {
  const user = await find(req.params.id);
  const { limit, skip } = page(req.query);
  const rows = await Follow.find({ [match]: user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).populate(field, present.AUTHOR);
  res.json({ users: rows.map(r => r[field]).filter(Boolean) });
};
exports.followers = relation('following', 'follower');
exports.following = relation('follower', 'following');
