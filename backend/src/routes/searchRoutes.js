import express from 'express';
import { search } from '../controllers/searchController.js';
import { optionalProtect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', optionalProtect, search);

export default router;
