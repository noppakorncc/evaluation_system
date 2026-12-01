// backend/routes/indicatorRoutes.js

import { Router } from 'express';
import {
    getIndicators,
    createIndicator,
    updateIndicator,
    deleteIndicator
} from '../controllers/indicatorController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// อ่าน: ทุกคนที่ล็อกอิน | เขียน: hr, admin
router.get('/', auth, getIndicators);
router.post('/', auth, authorize('hr', 'admin'), createIndicator);
router.put('/:id', auth, authorize('hr', 'admin'), updateIndicator);
router.delete('/:id', auth, authorize('hr', 'admin'), deleteIndicator);

export default router;
