import mongoose from 'mongoose';

const PostSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    trim: true,
    maxlength: [500, 'Post cannot exceed 500 characters']
  },
  images: [{
    type: String // Cloudinary URLs
  }],
  visibility: {
    type: String,
    enum: ['public', 'followers', 'private'],
    default: 'public'
  },
  // We will track likes and comments in later phases or as counts here
  likesCount: {
    type: Number,
    default: 0
  },
  commentsCount: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

// A post must have either text or an image
PostSchema.pre('validate', function() {
  if (!this.text && (!this.images || this.images.length === 0)) {
    this.invalidate('text', 'A post must contain text or an image.');
  }
});

// Indexes for performance scaling (Phase 12)
PostSchema.index({ visibility: 1, createdAt: -1 });
PostSchema.index({ user: 1, createdAt: -1 });

const Post = mongoose.model('Post', PostSchema);

export default Post;
