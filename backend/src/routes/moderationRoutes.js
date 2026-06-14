import express from 'express';
import {
  blockUser,
  unblockUser,
  muteUser,
  unmuteUser,
  reportContent,
  getReports,
  updateReportStatus,
  deleteReportedPost,
  banUser
} from '../controllers/moderationController.js';
import { protect, admin } from '../middlewares/authMiddleware.js';

const router = express.Router();

// User Actions
router.post('/block/:id', protect, blockUser);
router.delete('/block/:id', protect, unblockUser);
router.post('/mute/:id', protect, muteUser);
router.delete('/mute/:id', protect, unmuteUser);
router.post('/report', protect, reportContent);

// Admin Dashboard Actions
router.get('/admin/reports', protect, admin, getReports);
router.put('/admin/reports/:id', protect, admin, updateReportStatus);
router.delete('/admin/posts/:id', protect, admin, deleteReportedPost);
router.delete('/admin/users/:id', protect, admin, banUser);

export default router;
