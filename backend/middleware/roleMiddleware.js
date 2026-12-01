// backend/middleware/roleMiddleware.js

// ตรวจสิทธิ์ตาม role — ต้องวางต่อจาก auth() เสมอ (เพราะต้องมี req.user ก่อน)
// วิธีใช้: router.post('/', auth, authorize('admin', 'hr'), handler)
export function authorize(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(403).json({
                status: 'error',
                message: 'Unauthorized',
                data: null
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'error',
                message: 'Forbidden: you do not have permission',
                data: null
            });
        }

        next();
    }
};
