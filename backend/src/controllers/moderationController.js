import Block from '../models/Block.js';
import Mute from '../models/Mute.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import Post from '../models/Post.js';

// --- User Actions ---

export const blockUser = async (req, res, next) => {
  try {
    if (req.user.id === req.params.id) {
      return res.status(400).json({ status: 'error', message: 'Cannot block yourself' });
    }
    await Block.findOneAndUpdate(
      { blocker: req.user.id, blocked: req.params.id },
      { blocker: req.user.id, blocked: req.params.id },
      { upsert: true }
    );
    res.status(200).json({ status: 'success', message: 'User blocked' });
  } catch (err) { next(err); }
};

export const unblockUser = async (req, res, next) => {
  try {
    await Block.findOneAndDelete({ blocker: req.user.id, blocked: req.params.id });
    res.status(200).json({ status: 'success', message: 'User unblocked' });
  } catch (err) { next(err); }
};

export const muteUser = async (req, res, next) => {
  try {
    if (req.user.id === req.params.id) {
      return res.status(400).json({ status: 'error', message: 'Cannot mute yourself' });
    }
    await Mute.findOneAndUpdate(
      { muter: req.user.id, muted: req.params.id },
      { muter: req.user.id, muted: req.params.id },
      { upsert: true }
    );
    res.status(200).json({ status: 'success', message: 'User muted' });
  } catch (err) { next(err); }
};

export const unmuteUser = async (req, res, next) => {
  try {
    await Mute.findOneAndDelete({ muter: req.user.id, muted: req.params.id });
    res.status(200).json({ status: 'success', message: 'User unmuted' });
  } catch (err) { next(err); }
};

export const reportContent = async (req, res, next) => {
  try {
    const { reportedItemType, reportedItemId, reason } = req.body;

    // Check if report already exists from this user for this item
    const existing = await Report.findOne({ reporter: req.user.id, reportedItemType, reportedItemId });
    if (existing) {
      return res.status(400).json({ status: 'error', message: 'You have already reported this item' });
    }

    await Report.create({
      reporter: req.user.id,
      reportedItemType,
      reportedItemId,
      reason
    });

    res.status(201).json({ status: 'success', message: 'Report submitted successfully' });
  } catch (err) { next(err); }
};

// --- Admin Actions ---

export const getReports = async (req, res, next) => {
  try {
    const { status } = req.query; // 'pending', 'resolved', etc.
    const query = status ? { status } : {};

    const reports = await Report.find(query)
      .populate('reporter', 'name email')
      .populate({
        path: 'reportedItemId',
        select: 'name email text images user'
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ status: 'success', data: reports });
  } catch (err) { next(err); }
};

export const updateReportStatus = async (req, res, next) => {
  try {
    const { status } = req.body; // 'reviewed', 'resolved'
    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    res.status(200).json({ status: 'success', data: report });
  } catch (err) { next(err); }
};

export const deleteReportedPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ status: 'error', message: 'Post not found' });

    await post.deleteOne();
    // Auto-resolve related reports
    await Report.updateMany({ reportedItemType: 'Post', reportedItemId: req.params.id }, { status: 'resolved' });

    res.status(200).json({ status: 'success', message: 'Post deleted by admin' });
  } catch (err) { next(err); }
};

export const banUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ status: 'error', message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ status: 'error', message: 'Cannot ban an admin' });

    await user.deleteOne();
    // Also delete all their posts? Or mark them as inactive. For now, delete.
    await Post.deleteMany({ user: req.params.id });

    // Auto-resolve reports
    await Report.updateMany({ reportedItemType: 'User', reportedItemId: req.params.id }, { status: 'resolved' });

    res.status(200).json({ status: 'success', message: 'User banned and deleted' });
  } catch (err) { next(err); }
};
