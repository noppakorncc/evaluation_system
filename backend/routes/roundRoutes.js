// backend/routes/roundRoutes.js

import { Router } from 'express';
import {
    getRounds,
    getRound,
    createRound,
    updateRound,
    openRound,
    deleteRound
} from '../controllers/roundController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// อ่าน: ทุกคนที่ล็อกอิน | เขียน: hr, admin
router.get('/', auth, getRounds);
router.get('/:id', auth, getRound);
router.post('/', auth, authorize('hr', 'admin'), createRound);
router.put('/:id', auth, authorize('hr', 'admin'), updateRound);
router.patch('/:id/open', auth, authorize('hr', 'admin'), openRound);
router.delete('/:id', auth, authorize('hr', 'admin'), deleteRound);

export default router;
