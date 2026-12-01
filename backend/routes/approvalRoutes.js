// backend/routes/approvalRoutes.js

import { Router } from 'express';
import {
    getApprovals,
    getApproval,
    approveAssessment,
    returnAssessment
} from '../controllers/approvalController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// อนุมัติ/ส่งกลับ: ประธาน (chair) หรือ admin เท่านั้น
router.get('/', auth, authorize('chair', 'admin'), getApprovals);
router.get('/:id', auth, authorize('chair', 'admin'), getApproval);
router.post('/:id/approve', auth, authorize('chair', 'admin'), approveAssessment);
router.post('/:id/return', auth, authorize('chair', 'admin'), returnAssessment);

export default router;
