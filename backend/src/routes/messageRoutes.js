import express from 'express';
import {
  getUnreadMessageCount,
  getConversations,
  getOrCreateConversation,
  getMessages,
  sendMessage
} from '../controllers/messageController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/unread-count', protect, getUnreadMessageCount);
router.get('/conversations', protect, getConversations);
router.post('/conversations', protect, getOrCreateConversation);
router.get('/:conversationId', protect, getMessages);
router.post('/:conversationId', protect, sendMessage);

export default router;
