const Comment = require('../models/Comment');
const Follow = require('../models/Follow');
const Post = require('../models/Post');

exports.AUTHOR = 'name username profilePicture';

exports.posts = async (docs, me) => {
  const counts = await Comment.aggregate([
    { $match: { post: { $in: docs.map(p => p._id) } } },
    { $group: { _id: '$post', n: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map(c => [String(c._id), c.n]));
  return docs.map(p => ({
    id: p.id, user: p.user, content: p.content, image: p.image, createdAt: p.createdAt, updatedAt: p.updatedAt,
    likeCount: p.likes.length, liked: p.likes.some(id => id.equals(me)), commentCount: map.get(p.id) || 0,
  }));
};

exports.user = async (u, me) => {
  const [followersCount, followingCount, postsCount, isFollowing] = await Promise.all([
    Follow.countDocuments({ following: u._id }),
    Follow.countDocuments({ follower: u._id }),
    Post.countDocuments({ user: u._id }),
    Follow.exists({ follower: me, following: u._id }),
  ]);
  const data = u.toJSON();
  if (!u._id.equals(me)) delete data.email;
  return { ...data, followersCount, followingCount, postsCount, isFollowing: !!isFollowing };
};
