// backend/controllers/assignmentController.js

import db from '../config/database.js';

// [GET /api/assignments?round_id=] ดูการมอบหมายทั้งหมด — JOIN ชื่อผู้รับ/ผู้ประเมินมาให้เลย
export async function getAssignments(req, res) {
    const { round_id } = req.query;

    try {
        const sql = `
            SELECT a.id, a.round_id, a.assessee_id, a.evaluator_id, a.committee_role, a.status,
                   r.title AS round_title,
                   u1.full_name AS assessee_name,
                   u2.full_name AS evaluator_name
            FROM evaluator_assignments a
            JOIN evaluation_rounds r ON a.round_id = r.id
            JOIN users u1 ON a.assessee_id = u1.id
            JOIN users u2 ON a.evaluator_id = u2.id
            ${round_id ? 'WHERE a.round_id = ?' : ''}
            ORDER BY a.id DESC
        `;

        const [rows] = round_id
            ? await db.execute(sql, [round_id])
            : await db.execute(sql);

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลการมอบหมายสำเร็จ',
            data: {
                assignments: rows
            }
        });
    } catch (err) {
        console.error('getAssignments Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/assignments/my] งานที่ฉันต้องประเมิน — ใช้ id จาก token (ไม่รับจาก client)
export async function getMyAssignments(req, res) {
    try {
        const [rows] = await db.execute(
            `
            SELECT a.id, a.round_id, a.assessee_id, a.committee_role, a.status,
                   r.title AS round_title,
                   u.full_name AS assessee_name,
                   u.department AS assessee_department
            FROM evaluator_assignments a
            JOIN evaluation_rounds r ON a.round_id = r.id
            JOIN users u ON a.assessee_id = u.id
            WHERE a.evaluator_id = ?
            ORDER BY a.id DESC
            `,
            [req.user.id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลงานที่ได้รับมอบหมายสำเร็จ',
            data: {
                assignments: rows
            }
        });
    } catch (err) {
        console.error('getMyAssignments Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/assignments] มอบหมายกรรมการให้ผู้รับการประเมิน
// ขั้นตอน: ตรวจรอบ/คน/สิทธิ์ → กันซ้ำ → INSERT assignment → สร้าง assessment (type=evaluator) อัตโนมัติ
export async function createAssignment(req, res) {
    const { round_id, assessee_id, evaluator_id, committee_role } = req.body;

    if (!round_id || !assessee_id || !evaluator_id) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อน round_id, assessee_id และ evaluator_id',
            data: null
        });
    }

    if (Number(assessee_id) === Number(evaluator_id)) {
        return res.status(400).json({
            status: 'error',
            message: 'ไม่สามารถมอบหมายให้ประเมินตนเองได้',
            data: null
        });
    }

    // committee_role: chair = ประธานกรรมการ, member = กรรมการ
    const role = committee_role || 'member';

    if (!['chair', 'member'].includes(role)) {
        return res.status(400).json({
            status: 'error',
            message: 'committee_role ต้องเป็น chair หรือ member',
            data: null
        });
    }

    try {
        const [rounds] = await db.execute(
            'SELECT id FROM evaluation_rounds WHERE id = ?',
            [round_id]
        );

        if (rounds.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบรอบประเมิน',
                data: null
            });
        }

        const [assessees] = await db.execute(
            'SELECT id FROM users WHERE id = ?',
            [assessee_id]
        );

        if (assessees.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบผู้รับการประเมิน',
                data: null
            });
        }

        const [evaluators] = await db.execute(
            'SELECT id FROM users WHERE id = ?',
            [evaluator_id]
        );

        if (evaluators.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบผู้ประเมิน',
                data: null
            });
        }

        const [exists] = await db.execute(
            'SELECT id FROM evaluator_assignments WHERE round_id = ? AND assessee_id = ? AND evaluator_id = ?',
            [round_id, assessee_id, evaluator_id]
        );

        if (exists.length > 0) {
            return res.status(409).json({
                status: 'error',
                message: 'มอบหมายซ้ำ',
                data: null
            });
        }

        const [result] = await db.execute(
            'INSERT INTO evaluator_assignments (round_id, assessee_id, evaluator_id, committee_role, status) VALUES (?, ?, ?, ?, ?)',
            [round_id, assessee_id, evaluator_id, role, 'pending']
        );

        // สร้าง assessment ผูกกับ assignment นี้ทันที (1 assignment = 1 แบบประเมิน)
        await db.execute(
            'INSERT INTO assessments (round_id, assessee_id, evaluator_id, assignment_id, type, status) VALUES (?, ?, ?, ?, ?, ?)',
            [round_id, assessee_id, evaluator_id, result.insertId, 'evaluator', 'draft']
        );

        return res.status(201).json({
            status: 'success',
            message: 'มอบหมายผู้ประเมินสำเร็จ',
            data: {
                assignment: {
                    id: result.insertId,
                    round_id: round_id,
                    assessee_id: assessee_id,
                    evaluator_id: evaluator_id,
                    committee_role: role,
                    status: 'pending'
                }
            }
        });
    } catch (err) {
        console.error('createAssignment Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [DELETE /api/assignments/:id] ยกเลิกการมอบหมาย — assessment ที่ผูกอยู่ถูกลบตาม CASCADE
export async function deleteAssignment(req, res) {
    const { id } = req.params;

    try {
        const [result] = await db.execute(
            'DELETE FROM evaluator_assignments WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบการมอบหมาย',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'ยกเลิกการมอบหมายสำเร็จ',
            data: null
        });
    } catch (err) {
        console.error('deleteAssignment Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
