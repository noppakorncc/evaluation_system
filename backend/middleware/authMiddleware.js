// backend/middleware/authMiddleware.js

import jwt from 'jsonwebtoken';

// ตรวจ JWT ทุก request ที่ต้องล็อกอิน
// header ที่รับ: Authorization: Bearer <token> → ถอดรหัสแล้วเก็บ payload ไว้ที่ req.user
export function auth(req, res, next) {
    const header = req.headers['authorization'];

    if (!header) {
        return res.status(401).json({
            status: 'error',
            message: 'Login required',
            data: null
        });
    }

    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : header.trim();

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({
            status: 'error',
            message: 'Invalid or token expired',
            data: null
        });
    }
};
