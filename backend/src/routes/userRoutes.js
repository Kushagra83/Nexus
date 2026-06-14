import express from 'express';
import { getUserProfile, updateUserProfile } from '../controllers/userController.js';
import { followUser, unfollowUser, getFollowers, getFollowing, getSuggestedUsers } from '../controllers/followController.js';
import { protect, optionalProtect } from '../middlewares/authMiddleware.js';
import upload from '../middlewares/uploadMiddleware.js';

const router = express.Router();

// Social Graph Routes
router.get('/suggested', protect, getSuggestedUsers);
router.post('/:id/follow', protect, followUser);
router.delete('/:id/follow', protect, unfollowUser);
router.get('/:id/followers', getFollowers);
router.get('/:id/following', getFollowing);

// Profile Routes
router.put('/profile', protect, upload.single('avatar'), updateUserProfile);
router.get('/:id', optionalProtect, getUserProfile);

export default router;
