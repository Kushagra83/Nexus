import Follow from '../models/Follow.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';

// @desc    Follow a user
// @route   POST /api/v1/users/:id/follow
// @access  Private
export const followUser = async (req, res, next) => {
  try {
    if (req.user.id === req.params.id) {
      return res.status(400).json({ status: 'error', message: 'You cannot follow yourself' });
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ status: 'error', message: 'User not found' });
    }

    const existingFollow = await Follow.findOne({
      follower: req.user.id,
      following: req.params.id
    });

    if (existingFollow) {
      return res.status(400).json({ status: 'error', message: 'You are already following this user' });
    }

    await Follow.create({
      follower: req.user.id,
      following: req.params.id
    });

    const notification = await Notification.create({
      recipient: targetUser._id,
      sender: req.user.id,
      type: 'follow'
    });

    // Emit real-time notification
    const populatedNotif = await notification.populate('sender', 'name avatar');
    const io = req.app.get('io');
    io.to(targetUser._id.toString()).emit('notification:new', populatedNotif);

    res.status(200).json({ status: 'success', message: 'User followed successfully' });
  } catch (err) {
    next(err);
  }
};

// @desc    Unfollow a user
// @route   DELETE /api/v1/users/:id/follow
// @access  Private
export const unfollowUser = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ status: 'error', message: 'User not found' });
    }

    await Follow.findOneAndDelete({
      follower: req.user.id,
      following: req.params.id
    });

    res.status(200).json({ status: 'success', message: 'User unfollowed successfully' });
  } catch (err) {
    next(err);
  }
};

// @desc    Get user followers
// @route   GET /api/v1/users/:id/followers
// @access  Public
export const getFollowers = async (req, res, next) => {
  try {
    const followers = await Follow.find({ following: req.params.id })
      .populate('follower', 'name email avatar bio')
      .exec();

    res.status(200).json({
      status: 'success',
      count: followers.length,
      data: followers.map(f => f.follower)
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get user following
// @route   GET /api/v1/users/:id/following
// @access  Public
export const getFollowing = async (req, res, next) => {
  try {
    const following = await Follow.find({ follower: req.params.id })
      .populate('following', 'name email avatar bio')
      .exec();

    res.status(200).json({
      status: 'success',
      count: following.length,
      data: following.map(f => f.following)
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get suggested users
// @route   GET /api/v1/users/suggested
// @access  Private
export const getSuggestedUsers = async (req, res, next) => {
  try {
    // Basic suggestion: Find users not followed by the current user
    const following = await Follow.find({ follower: req.user.id }).select('following');
    const followingIds = following.map(f => f.following);
    followingIds.push(req.user.id); // Exclude self

    const suggested = await User.find({ _id: { $nin: followingIds } })
      .select('name email avatar bio')
      .limit(5);

    res.status(200).json({
      status: 'success',
      data: suggested
    });
  } catch (err) {
    next(err);
  }
};
