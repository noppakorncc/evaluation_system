// backend/routes/resultRoutes.js

import { Router } from 'express';
import { getResults, getMyResults, getResult } from '../controllers/resultController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// /me ต้องอยู่ก่อน /:id
router.get('/', auth, authorize('admin', 'hr', 'chair'), getResults);
router.get('/me', auth, getMyResults);
router.get('/:id', auth, getResult);

export default router;
