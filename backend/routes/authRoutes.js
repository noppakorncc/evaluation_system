// backend/routes/authRoutes.js

import { Router } from 'express';
import { register, login, getMe, updateProfile } from '../controllers/authController.js';
import { auth } from '../middleware/authMiddleware.js';

const router = Router();

// register / login ไม่ต้องใช้ token, ที่เหลือต้องล็อกอิน
router.post('/register', register);
router.post('/login', login);
router.get('/me', auth, getMe);
router.put('/profile', auth, updateProfile);

export default router;
