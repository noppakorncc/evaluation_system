// backend/controllers/approvalController.js

import db from '../config/database.js';

// [GET /api/approvals] คิวรออนุมัติ — เฉพาะ evaluator ที่ status = submitted
export async function getApprovals(req, res) {
    try {
        const [rows] = await db.execute(
            `
            SELECT a.id, a.round_id, a.assessee_id, a.evaluator_id, a.status,
                   a.total_score, a.submitted_at,
                   r.title AS round_title,
                   u1.full_name AS assessee_name,
                   u2.full_name AS evaluator_name
            FROM assessments a
            JOIN evaluation_rounds r ON a.round_id = r.id
            JOIN users u1 ON a.assessee_id = u1.id
            JOIN users u2 ON a.evaluator_id = u2.id
            WHERE a.type = 'evaluator' AND a.status = 'submitted'
            ORDER BY a.id DESC
            `
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลรายการรออนุมัติสำเร็จ',
            data: {
                approvals: rows
            }
        });
    } catch (err) {
        console.error('getApprovals Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/approvals/:id] ดูรายละเอียดก่อนอนุมัติ — JOIN ชื่อคน + คะแนนรายตัวชี้วัด
export async function getApproval(req, res) {
    const { id } = req.params;

    try {
        const [rows] = await db.execute(
            `
            SELECT a.id, a.round_id, a.assessee_id, a.evaluator_id, a.status,
                   a.comment, a.total_score, a.submitted_at, a.approver_comment,
                   r.title AS round_title,
                   u1.full_name AS assessee_name,
                   u2.full_name AS evaluator_name
            FROM assessments a
            JOIN evaluation_rounds r ON a.round_id = r.id
            JOIN users u1 ON a.assessee_id = u1.id
            JOIN users u2 ON a.evaluator_id = u2.id
            WHERE a.id = ? AND a.type = 'evaluator'
            `,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบแบบประเมิน',
                data: null
            });
        }

        const [scores] = await db.execute(
            `
            SELECT t.title AS topic_title, i.title AS indicator_title,
                   i.max_score, i.weight, s.score, s.comment
            FROM assessment_scores s
            JOIN evaluation_indicators i ON s.indicator_id = i.id
            JOIN evaluation_topics t ON i.topic_id = t.id
            WHERE s.assessment_id = ?
            ORDER BY t.id, i.id
            `,
            [id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลสำเร็จ',
            data: {
                assessment: rows[0],
                scores: scores
            }
        });
    } catch (err) {
        console.error('getApproval Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/approvals/:id/approve] อนุมัติผล — submitted → approved (อนุมัติซ้ำไม่ได้)
export async function approveAssessment(req, res) {
    const { id } = req.params;
    const { approver_comment } = req.body;

    try {
        const [rows] = await db.execute(
            "SELECT id, status FROM assessments WHERE id = ? AND type = 'evaluator'",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบแบบประเมิน',
                data: null
            });
        }

        if (rows[0].status !== 'submitted') {
            return res.status(400).json({
                status: 'error',
                message: 'อนุมัติได้เฉพาะแบบประเมินที่ส่งแล้วเท่านั้น',
                data: null
            });
        }

        await db.execute(
            "UPDATE assessments SET status = 'approved', approver_id = ?, approver_comment = ?, approved_at = NOW() WHERE id = ?",
            [req.user.id, approver_comment || null, id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'อนุมัติผลการประเมินสำเร็จ',
            data: {
                assessment_id: Number(id),
                status: 'approved'
            }
        });
    } catch (err) {
        console.error('approveAssessment Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/approvals/:id/return] ส่งกลับให้แก้ — submitted → returned และ assignment กลับเป็น pending
export async function returnAssessment(req, res) {
    const { id } = req.params;
    const { approver_comment } = req.body;

    if (!approver_comment) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อนเหตุผลที่ส่งกลับ',
            data: null
        });
    }

    try {
        const [rows] = await db.execute(
            "SELECT id, status, assignment_id FROM assessments WHERE id = ? AND type = 'evaluator'",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบแบบประเมิน',
                data: null
            });
        }

        if (rows[0].status !== 'submitted') {
            return res.status(400).json({
                status: 'error',
                message: 'ส่งกลับได้เฉพาะแบบประเมินที่ส่งแล้วเท่านั้น',
                data: null
            });
        }

        await db.execute(
            "UPDATE assessments SET status = 'returned', approver_id = ?, approver_comment = ? WHERE id = ?",
            [req.user.id, approver_comment, id]
        );

        if (rows[0].assignment_id) {
            await db.execute(
                "UPDATE evaluator_assignments SET status = 'pending' WHERE id = ?",
                [rows[0].assignment_id]
            );
        }

        return res.status(200).json({
            status: 'success',
            message: 'ส่งกลับเพื่อแก้ไขสำเร็จ',
            data: {
                assessment_id: Number(id),
                status: 'returned'
            }
        });
    } catch (err) {
        console.error('returnAssessment Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
