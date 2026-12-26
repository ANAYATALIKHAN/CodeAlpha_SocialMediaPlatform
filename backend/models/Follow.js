const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const followSchema = new mongoose.Schema({
  follower: { type: ObjectId, ref: 'User', required: true },
  following: { type: ObjectId, ref: 'User', required: true },
}, { timestamps: true });

followSchema.pre('validate', function () {
  if (this.follower?.equals(this.following)) this.invalidate('following', 'You cannot follow yourself');
});
followSchema.index({ follower: 1, following: 1 }, { unique: true });
followSchema.index({ following: 1 });

module.exports = mongoose.model('Follow', followSchema);
