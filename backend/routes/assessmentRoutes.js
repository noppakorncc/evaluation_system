// backend/routes/assessmentRoutes.js

import { Router } from 'express';
import {
    getSelfAssessments,
    createSelfAssessment,
    getSelfAssessment,
    saveSelfAssessment,
    getAssignedAssessments,
    getAssessment,
    saveScore,
    submitAssessment
} from '../controllers/assessmentController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// หมายเหตุ: route ที่เป็น path คงที่ (/self, /assigned) ต้องมาก่อน /:id
// ไม่อย่างนั้น Express จะเอา "self" ไป match เป็น :id

// ---------- แบบประเมินตนเอง ----------
router.get('/self', auth, getSelfAssessments);
router.post('/self', auth, createSelfAssessment);
router.get('/self/:id', auth, getSelfAssessment);
router.put('/self/:id', auth, saveSelfAssessment);

// ---------- งานที่ผู้ประเมินได้รับมอบหมาย ----------
router.get('/assigned', auth, authorize('evaluator'), getAssignedAssessments);

// ---------- แบบประเมินทั่วไป (ต้องอยู่ท้ายสุด) ----------
router.get('/:id', auth, getAssessment);
router.post('/:id/score', auth, authorize('evaluator'), saveScore);
router.put('/:id/score', auth, authorize('evaluator'), saveScore);
router.post('/:id/submit', auth, submitAssessment);

export default router;
