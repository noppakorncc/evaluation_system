// backend/routes/uploadRoutes.js

import { Router } from 'express';
import multer from 'multer';
import { uploadFile, getFile } from '../controllers/uploadController.js';
import { auth } from '../middleware/authMiddleware.js';

const router = Router();

// อัปโหลด: เก็บไฟล์ใน memory (BLOB) ไม่เขียนลงดิสก์ — จำกัด 5 MB และเฉพาะ pdf/jpg/png
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (!ALLOWED_TYPES.includes(file.mimetype)) {
            return cb(new Error('Only PDF, JPG, JPEG, PNG are allowed'));
        }
        cb(null, true);
    }
});

router.post('/', auth, upload.single('file'), uploadFile);
router.get('/:id', auth, getFile);

export default router;
