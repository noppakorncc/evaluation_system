// backend/routes/dashboardRoutes.js

import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { auth } from '../middleware/authMiddleware.js';

const router = Router();

// สรุปภาพรวมตาม role — ทุก role เรียก endpoint เดียวกันได้
router.get('/', auth, getDashboard);

export default router;
