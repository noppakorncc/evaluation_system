// backend/routes/assignmentRoutes.js

import { Router } from 'express';
import {
    getAssignments,
    getMyAssignments,
    createAssignment,
    deleteAssignment
} from '../controllers/assignmentController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// /my ต้องอยู่ก่อน /:id (ถ้ามี) เพื่อไม่ให้ถูกจับเป็น id
router.get('/', auth, authorize('admin', 'hr', 'chair'), getAssignments);
router.get('/my', auth, authorize('evaluator'), getMyAssignments);
router.post('/', auth, authorize('admin', 'hr'), createAssignment);
router.delete('/:id', auth, authorize('admin', 'hr'), deleteAssignment);

export default router;
