// backend/controllers/resultController.js

import db from '../config/database.js';

// [GET /api/results] สรุปผลทุกคน — เอาเฉพาะ evaluator ที่ approved
// final_score = AVG(total_score) ของกรรมการทุกคน (ไม่นับ self)
export async function getResults(req, res) {
    try {
        const [rows] = await db.execute(
            `
            SELECT a.round_id, a.assessee_id,
                   r.title AS round_title,
                   u.full_name AS assessee_name,
                   u.department AS assessee_department,
                   COUNT(*) AS evaluator_count,
                   AVG(a.total_score) AS final_score
            FROM assessments a
            JOIN evaluation_rounds r ON a.round_id = r.id
            JOIN users u ON a.assessee_id = u.id
            WHERE a.type = 'evaluator' AND a.status = 'approved'
            GROUP BY a.round_id, a.assessee_id, r.title, u.full_name, u.department
            ORDER BY a.round_id DESC, a.assessee_id
            `
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงผลการประเมินสำเร็จ',
            data: {
                results: rows
            }
        });
    } catch (err) {
        console.error('getResults Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/results/me] ผลการประเมินของฉัน — WHERE assessee_id = ฉัน (จาก token)
export async function getMyResults(req, res) {
    try {
        const [rows] = await db.execute(
            `
            SELECT a.round_id,
                   r.title AS round_title,
                   COUNT(*) AS evaluator_count,
                   AVG(a.total_score) AS final_score
            FROM assessments a
            JOIN evaluation_rounds r ON a.round_id = r.id
            WHERE a.type = 'evaluator' AND a.status = 'approved' AND a.assessee_id = ?
            GROUP BY a.round_id, r.title
            ORDER BY a.round_id DESC
            `,
            [req.user.id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงผลการประเมินของฉันสำเร็จ',
            data: {
                results: rows
            }
        });
    } catch (err) {
        console.error('getMyResults Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/results/:id] ผลรายฉบับ + คะแนนรายตัวชี้วัด
// สิทธิ์: assessee เห็นของตัวเอง, evaluator เห็นของตัวเอง/คนที่ตนประเมิน, staff เห็นได้หมด
export async function getResult(req, res) {
    const { id } = req.params;

    try {
        const [rows] = await db.execute(
            `
            SELECT a.id, a.round_id, a.assessee_id, a.evaluator_id, a.total_score,
                   a.approved_at, a.approver_comment,
                   r.title AS round_title,
                   u1.full_name AS assessee_name,
                   u2.full_name AS evaluator_name
            FROM assessments a
            JOIN evaluation_rounds r ON a.round_id = r.id
            JOIN users u1 ON a.assessee_id = u1.id
            JOIN users u2 ON a.evaluator_id = u2.id
            WHERE a.id = ? AND a.type = 'evaluator' AND a.status = 'approved'
            `,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบผลการประเมิน',
                data: null
            });
        }

        const result = rows[0];

        if (
            req.user.role === 'assessee' &&
            result.assessee_id !== req.user.id
        ) {
            return res.status(403).json({
                status: 'error',
                message: 'ไม่มีสิทธิ์เข้าถึงผลการประเมินนี้',
                data: null
            });
        }

        if (
            req.user.role === 'evaluator' &&
            result.evaluator_id !== req.user.id &&
            result.assessee_id !== req.user.id
        ) {
            return res.status(403).json({
                status: 'error',
                message: 'ไม่มีสิทธิ์เข้าถึงผลการประเมินนี้',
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
            message: 'ดึงข้อมูลผลการประเมินสำเร็จ',
            data: {
                result: result,
                scores: scores
            }
        });
    } catch (err) {
        console.error('getResult Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
