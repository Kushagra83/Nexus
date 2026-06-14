import User from '../models/User.js';
import Post from '../models/Post.js';

export const search = async (req, res, next) => {
  try {
    const { q, type } = req.query; // type can be 'users' or 'posts'
    if (!q) return res.status(200).json({ status: 'success', data: [] });

    // Case-insensitive regex
    const regex = new RegExp(q, 'i');

    if (type === 'users') {
      const users = await User.find({ name: regex })
        .select('name email avatar bio')
        .limit(10);
      return res.status(200).json({ status: 'success', data: users });
    }

    if (type === 'posts') {
      const posts = await Post.find({ text: regex, visibility: 'public' })
        .populate('user', 'name email avatar')
        .sort({ createdAt: -1 })
        .limit(10);
      return res.status(200).json({ status: 'success', data: posts });
    }

    res.status(400).json({ status: 'error', message: 'Invalid search type' });
  } catch (err) {
    next(err);
  }
};
