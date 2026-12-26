const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const postSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true },
  content: { type: String, trim: true, maxlength: 2000, default: '' },
  image: { type: String, default: '' },
  likes: [{ type: ObjectId, ref: 'User' }],
}, { timestamps: true });

postSchema.pre('validate', function () {
  if (!this.content && !this.image) this.invalidate('content', 'A post needs text or an image');
});
postSchema.index({ createdAt: -1 });
postSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
