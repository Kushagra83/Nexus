import express from 'express';
import { 
  createPost, getPosts, getFollowingPosts, getUserPosts, deletePost,
  toggleLike, getComments, addComment
} from '../controllers/postController.js';
import { protect, optionalProtect } from '../middlewares/authMiddleware.js';
import uploadPostImages from '../middlewares/uploadPostMiddleware.js';

const router = express.Router();

router.post('/', protect, uploadPostImages.array('images', 4), createPost);
router.get('/', optionalProtect, getPosts);
router.get('/following', protect, getFollowingPosts);
router.get('/user/:userId', optionalProtect, getUserPosts);
router.delete('/:id', protect, deletePost);

// Interactions (Phase 7)
router.post('/:id/like', protect, toggleLike);
router.get('/:id/comments', optionalProtect, getComments);
router.post('/:id/comments', protect, addComment);

export default router;
