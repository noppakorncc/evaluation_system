// backend/routes/topicRoutes.js

import { Router } from 'express';
import { getTopics, createTopic, updateTopic, deleteTopic } from '../controllers/topicController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// อ่าน: ทุกคนที่ล็อกอิน | เขียน: hr, admin
router.get('/', auth, getTopics);
router.post('/', auth, authorize('hr', 'admin'), createTopic);
router.put('/:id', auth, authorize('hr', 'admin'), updateTopic);
router.delete('/:id', auth, authorize('hr', 'admin'), deleteTopic);

export default router;
