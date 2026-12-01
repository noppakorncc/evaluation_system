// backend/routes/userRoutes.js

import { Router } from 'express';
import { getUsers, getUser, createUser, updateUser, deleteUser } from '../controllers/userController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// อ่าน: admin/hr | เพิ่ม/แก้/ลบ: admin เท่านั้น
router.get('/', auth, authorize('admin', 'hr'), getUsers);
router.get('/:id', auth, authorize('admin', 'hr'), getUser);
router.post('/', auth, authorize('admin'), createUser);
router.put('/:id', auth, authorize('admin'), updateUser);
router.delete('/:id', auth, authorize('admin'), deleteUser);

export default router;
