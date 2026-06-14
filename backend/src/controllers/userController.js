import User from '../models/User.js';
import Follow from '../models/Follow.js';

// @desc    Get user profile by ID
// @route   GET /api/v1/users/:id
// @access  Public
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password -resetPasswordToken -resetPasswordExpire -verificationToken');
    
    if (!user) {
      return res.status(404).json({ status: 'error', message: 'User not found' });
    }

    const followersCount = await Follow.countDocuments({ following: user._id });
    const followingCount = await Follow.countDocuments({ follower: user._id });
    
    let isFollowing = false;
    
    // Check if the requester is authenticated (by checking req.headers manually or relying on a loose protect middleware)
    // To keep it simple, we can pass a query param or parse JWT here if we want `isFollowing` accurately.
    // Let's rely on the frontend checking if currentUser._id is in the followers array, or we can check here.
    if (req.user) {
       const follow = await Follow.findOne({ follower: req.user.id, following: user._id });
       if (follow) isFollowing = true;
    }

    res.status(200).json({
      status: 'success',
      data: {
        ...user._doc,
        followersCount,
        followingCount,
        isFollowing
      }
    });
  } catch (err) {
    if(err.name === 'CastError') {
      return res.status(404).json({ status: 'error', message: 'User not found' });
    }
    next(err);
  }
};

// @desc    Update user profile
// @route   PUT /api/v1/users/profile
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (user) {
      user.name = req.body.name || user.name;
      user.bio = req.body.bio !== undefined ? req.body.bio : user.bio;
      
      // If a file was uploaded, Cloudinary returns the path in req.file.path
      if (req.file) {
        user.avatar = req.file.path;
      }

      const updatedUser = await user.save();

      res.status(200).json({
        status: 'success',
        data: {
          _id: updatedUser._id,
          name: updatedUser.name,
          email: updatedUser.email,
          avatar: updatedUser.avatar,
          bio: updatedUser.bio
        }
      });
    } else {
      res.status(404).json({ status: 'error', message: 'User not found' });
    }
  } catch (err) {
    next(err);
  }
};
