const Post = require('../models/Post');
const Comment = require('../models/Comment');
const upload = require('../middleware/upload');
const present = require('../utils/present');
const { page } = require('../utils/query');
const httpError = require('../utils/httpError');

const find = async id => {
  const post = await Post.findById(id);
  if (!post) throw httpError(404, 'Post not found');
  return post;
};
const own = (doc, req) => { if (!doc.user.equals(req.user._id)) throw httpError(403, 'Not allowed'); };
const one = async (post, me) => (await present.posts([await post.populate('user', present.AUTHOR)], me))[0];
const text = v => {
  if (v !== undefined && typeof v !== 'string') throw httpError(400, 'Invalid input');
  return (v || '').trim();
};

exports.create = async (req, res) => {
  const content = text(req.body?.content);
  if (content.length > 2000) throw httpError(400, 'Post is too long');
  if (!content && !req.file) throw httpError(400, 'A post needs text or an image');
  const image = await upload.save(req.file);
  const post = await Post.create({ user: req.user._id, content, image }).catch(async err => { await upload.remove(image); throw err; });
  res.status(201).json({ post: await one(post, req.user._id) });
};

exports.list = async (req, res) => {
  const { limit, skip } = page(req.query);
  const docs = await Post.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', present.AUTHOR);
  res.json({ posts: await present.posts(docs, req.user._id) });
};

exports.get = async (req, res) => res.json({ post: await one(await find(req.params.id), req.user._id) });

exports.update = async (req, res) => {
  const post = await find(req.params.id);
  own(post, req);
  post.content = text(req.body?.content);
  await post.save();
  res.json({ post: await one(post, req.user._id) });
};

exports.remove = async (req, res) => {
  const post = await find(req.params.id);
  own(post, req);
  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();
  await upload.remove(post.image);
  res.json({ message: 'Post deleted' });
};

exports.toggleLike = async (req, res) => {
  const { _id } = await find(req.params.id);
  const me = req.user._id;
  const added = await Post.updateOne({ _id, likes: { $ne: me } }, { $addToSet: { likes: me } }, { timestamps: false });
  if (!added.modifiedCount) await Post.updateOne({ _id }, { $pull: { likes: me } }, { timestamps: false });
  const post = await find(_id);
  res.json({ liked: !!added.modifiedCount, likeCount: post.likes.length });
};

exports.comments = async (req, res) => {
  const post = await find(req.params.id);
  const { limit, skip } = page(req.query);
  const comments = await Comment.find({ post: post._id }).sort({ createdAt: 1 }).skip(skip).limit(limit).populate('user', present.AUTHOR);
  res.json({ comments });
};

exports.addComment = async (req, res) => {
  const post = await find(req.params.id);
  const body = text(req.body?.text);
  if (!body || body.length > 500) throw httpError(400, 'Comment must be 1-500 characters');
  const comment = await Comment.create({ post: post._id, user: req.user._id, text: body });
  res.status(201).json({ comment: await comment.populate('user', present.AUTHOR) });
};

exports.removeComment = async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw httpError(404, 'Comment not found');
  own(comment, req);
  await comment.deleteOne();
  res.json({ message: 'Comment deleted' });
};
