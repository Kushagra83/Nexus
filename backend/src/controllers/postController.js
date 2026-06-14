import Post from '../models/Post.js';
import Follow from '../models/Follow.js';
import Like from '../models/Like.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';
import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

// Helper to attach like info
const attachPostInfo = async (posts, userId) => {
  if (!userId) return posts;
  return Promise.all(posts.map(async (post) => {
    const isLiked = await Like.exists({ post: post._id, user: userId });
    return { ...post._doc, isLiked: !!isLiked };
  }));
};

export const createPost = async (req, res, next) => {
  try {
    const { text, visibility } = req.body;
    let images = req.files && req.files.length > 0 ? req.files.map(f => f.path) : [];

    const post = await Post.create({
      user: req.user.id, text, images, visibility: visibility || 'public'
    });
    const populatedPost = await post.populate('user', 'name email avatar');

    cache.flushAll(); // Clear cache when a new post is created

    res.status(201).json({ status: 'success', data: { ...populatedPost._doc, isLiked: false } });
  } catch (err) { next(err); }
};

// Phase 6: Global Feed + Pagination
export const getPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const cacheKey = `global_posts_${page}_${limit}`;
    let posts = cache.get(cacheKey);

    if (!posts) {
      posts = await Post.find({ visibility: 'public' })
        .populate('user', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip).limit(limit);
      cache.set(cacheKey, posts);
    }

    const data = await attachPostInfo(posts, req.user?.id);
    res.status(200).json({ status: 'success', count: data.length, page, data });
  } catch (err) { next(err); }
};

// Phase 6: Following Feed
export const getFollowingPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;

    const follows = await Follow.find({ follower: req.user.id }).select('following');
    const followingIds = follows.map(f => f.following);
    followingIds.push(req.user.id);

    const posts = await Post.find({ user: { $in: followingIds } })
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(limit);

    const data = await attachPostInfo(posts, req.user.id);
    res.status(200).json({ status: 'success', count: data.length, page, data });
  } catch (err) { next(err); }
};

export const getUserPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    let query = { user: req.params.userId, visibility: 'public' };
    if (req.user && req.user.id === req.params.userId) query = { user: req.params.userId };

    const posts = await Post.find(query).populate('user', 'name email avatar')
      .sort({ createdAt: -1 }).skip((page - 1) * 10).limit(10);
    const data = await attachPostInfo(posts, req.user?.id);
    res.status(200).json({ status: 'success', data });
  } catch (err) { next(err); }
};

export const updatePost = async (req, res, next) => {
  // to-do
};

export const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ status: 'error', message: 'Not found' });
    if (post.user.toString() !== req.user.id) return res.status(403).json({ status: 'error' });

    await post.deleteOne();
    await Like.deleteMany({ post: post._id });
    await Comment.deleteMany({ post: post._id });

    cache.flushAll(); // Clear cache when a post is deleted

    res.status(200).json({ status: 'success' });
  } catch (err) { next(err); }
};

// Phase 7: Likes
export const toggleLike = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ status: 'error', message: 'Not found' });

    const existingLike = await Like.findOne({ user: req.user.id, post: post._id });
    if (existingLike) {
      await existingLike.deleteOne();
      post.likesCount = Math.max(0, post.likesCount - 1);
    } else {
      await Like.create({ user: req.user.id, post: post._id });
      post.likesCount += 1;

      // Notify
      if (post.user.toString() !== req.user.id) {
        const notification = await Notification.create({
          recipient: post.user,
          sender: req.user.id,
          type: 'like',
          post: post._id
        });
        const populatedNotif = await notification.populate([{ path: 'sender', select: 'name avatar' }, { path: 'post', select: 'text images' }]);
        const io = req.app.get('io');
        io.to(post.user.toString()).emit('notification:new', populatedNotif);
      }
    }
    await post.save();
    res.status(200).json({ status: 'success', isLiked: !existingLike, likesCount: post.likesCount });
  } catch (err) { next(err); }
};

// Phase 7: Comments
export const getComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .populate('user', 'name avatar')
      .sort({ createdAt: 1 });
    res.status(200).json({ status: 'success', data: comments });
  } catch (err) { next(err); }
};

export const addComment = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ status: 'error' });

    const comment = await Comment.create({ user: req.user.id, post: post._id, text: req.body.text });
    post.commentsCount += 1;
    await post.save();

    // Notify
    if (post.user.toString() !== req.user.id) {
      const notification = await Notification.create({
        recipient: post.user,
        sender: req.user.id,
        type: 'comment',
        post: post._id
      });
      const populatedNotif = await notification.populate([{ path: 'sender', select: 'name avatar' }, { path: 'post', select: 'text images' }]);
      const io = req.app.get('io');
      io.to(post.user.toString()).emit('notification:new', populatedNotif);
    }

    await comment.populate('user', 'name avatar');
    res.status(201).json({ status: 'success', data: comment, commentsCount: post.commentsCount });
  } catch (err) { next(err); }
};
