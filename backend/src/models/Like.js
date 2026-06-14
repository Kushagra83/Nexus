import mongoose from 'mongoose';

const LikeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true
  }
}, { timestamps: true });

LikeSchema.index({ user: 1, post: 1 }, { unique: true });

const Like = mongoose.model('Like', LikeSchema);

export default Like;
