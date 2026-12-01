// backend/controllers/dashboardController.js

import db from '../config/database.js';

// [GET /api/dashboard] สรุปตัวเลขตาม role ของคนที่ล็อกอิน
// assessee = ความคืบหน้าตัวเอง, evaluator = งานที่ได้, staff = ภาพรวมทั้งระบบ
export async function getDashboard(req, res) {
    try {
        // ---------- assessee: ดูของตัวเอง ----------
        if (req.user.role === 'assessee') {
            const [selfTotal] = await db.execute(
                "SELECT COUNT(*) AS total FROM assessments WHERE type = 'self' AND assessee_id = ?",
                [req.user.id]
            );

            const [selfSubmitted] = await db.execute(
                "SELECT COUNT(*) AS total FROM assessments WHERE type = 'self' AND status = 'submitted' AND assessee_id = ?",
                [req.user.id]
            );

            const [approved] = await db.execute(
                "SELECT COUNT(*) AS total FROM assessments WHERE type = 'evaluator' AND status = 'approved' AND assessee_id = ?",
                [req.user.id]
            );

            return res.status(200).json({
                status: 'success',
                message: 'ดึงข้อมูล Dashboard สำเร็จ',
                data: {
                    dashboard: {
                        self_total: selfTotal[0].total,
                        self_submitted: selfSubmitted[0].total,
                        approved_results: approved[0].total
                    }
                }
            });
        }

        // ---------- evaluator: งานที่ได้รับมอบหมาย ----------
        if (req.user.role === 'evaluator') {
            const [assigned] = await db.execute(
                "SELECT COUNT(*) AS total FROM assessments WHERE type = 'evaluator' AND evaluator_id = ?",
                [req.user.id]
            );

            const [draft] = await db.execute(
                "SELECT COUNT(*) AS total FROM assessments WHERE type = 'evaluator' AND status = 'draft' AND evaluator_id = ?",
                [req.user.id]
            );

            const [submitted] = await db.execute(
                "SELECT COUNT(*) AS total FROM assessments WHERE type = 'evaluator' AND status = 'submitted' AND evaluator_id = ?",
                [req.user.id]
            );

            return res.status(200).json({
                status: 'success',
                message: 'ดึงข้อมูล Dashboard สำเร็จ',
                data: {
                    dashboard: {
                        assigned_total: assigned[0].total,
                        draft_total: draft[0].total,
                        submitted_total: submitted[0].total
                    }
                }
            });
        }

        // ---------- admin / hr / chair: ภาพรวมทั้งระบบ ----------
        const [users] = await db.execute('SELECT COUNT(*) AS total FROM users');
        const [rounds] = await db.execute('SELECT COUNT(*) AS total FROM evaluation_rounds');
        const [draft] = await db.execute(
            "SELECT COUNT(*) AS total FROM assessments WHERE type = 'evaluator' AND status = 'draft'"
        );
        const [submitted] = await db.execute(
            "SELECT COUNT(*) AS total FROM assessments WHERE type = 'evaluator' AND status = 'submitted'"
        );
        const [approved] = await db.execute(
            "SELECT COUNT(*) AS total FROM assessments WHERE type = 'evaluator' AND status = 'approved'"
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูล Dashboard สำเร็จ',
            data: {
                dashboard: {
                    total_users: users[0].total,
                    total_rounds: rounds[0].total,
                    pending_assessments: draft[0].total,
                    submitted_assessments: submitted[0].total,
                    approved_assessments: approved[0].total
                }
            }
        });
    } catch (err) {
        console.error('getDashboard Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
