// backend/controllers/assessmentController.js

import db from '../config/database.js';

// ตัวช่วยภายใน: ดึงตัวชี้วัดทั้งรอบ พร้อมชื่อหัวข้อ (JOIN topics) + คำอธิบายสเกล
async function getRoundIndicators(roundId) {
    const [rows] = await db.execute(
        `
        SELECT i.id, i.title, i.description, i.max_score, i.weight,
               i.scale_type, i.level1_desc, i.level2_desc, i.level3_desc, i.level4_desc,
               i.required_evidence, t.title AS topic_title
        FROM evaluation_indicators i
        JOIN evaluation_topics t ON i.topic_id = t.id
        WHERE t.round_id = ?
        ORDER BY t.id, i.id
        `,
        [roundId]
    );

    return rows;
}

// [GET /api/assessments/self] รายการแบบประเมินตนเองของฉัน (type = self)
export async function getSelfAssessments(req, res) {
    const { round_id } = req.query;

    try {
        const sql = `
            SELECT a.id, a.round_id, a.status, a.total_score, a.submitted_at,
                   r.title AS round_title
            FROM assessments a
            JOIN evaluation_rounds r ON a.round_id = r.id
            WHERE a.assessee_id = ? AND a.type = 'self'
            ${round_id ? 'AND a.round_id = ?' : ''}
            ORDER BY a.id DESC
        `;

        const [rows] = round_id
            ? await db.execute(sql, [req.user.id, round_id])
            : await db.execute(sql, [req.user.id]);

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลแบบประเมินตนเองสำเร็จ',
            data: {
                assessments: rows
            }
        });
    } catch (err) {
        console.error('getSelfAssessments Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/assessments/self] สร้างแบบประเมินตนเอง — รอบต้องเปิด และ 1 คนมีได้ 1 ฉบับต่อรอบ
export async function createSelfAssessment(req, res) {
    const { round_id } = req.body;

    if (!round_id) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อน round_id',
            data: null
        });
    }

    try {
        const [rounds] = await db.execute(
            'SELECT id, is_open FROM evaluation_rounds WHERE id = ?',
            [round_id]
        );

        if (rounds.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบรอบประเมิน',
                data: null
            });
        }

        if (rounds[0].is_open !== 1) {
            return res.status(400).json({
                status: 'error',
                message: 'รอบประเมินยังไม่เปิด',
                data: null
            });
        }

        const [exists] = await db.execute(
            "SELECT id FROM assessments WHERE round_id = ? AND assessee_id = ? AND type = 'self'",
            [round_id, req.user.id]
        );

        if (exists.length > 0) {
            return res.status(409).json({
                status: 'error',
                message: 'มีแบบประเมินตนเองในรอบนี้แล้ว',
                data: {
                    assessment_id: exists[0].id
                }
            });
        }

        const [result] = await db.execute(
            "INSERT INTO assessments (round_id, assessee_id, type, status) VALUES (?, ?, 'self', 'draft')",
            [round_id, req.user.id]
        );

        return res.status(201).json({
            status: 'success',
            message: 'สร้างแบบประเมินตนเองสำเร็จ',
            data: {
                assessment: {
                    id: result.insertId,
                    round_id: round_id,
                    assessee_id: req.user.id,
                    type: 'self',
                    status: 'draft'
                }
            }
        });
    } catch (err) {
        console.error('createSelfAssessment Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/assessments/self/:id] ดูแบบประเมินตนเอง + ตัวชี้วัด + คะแนน + ไฟล์หลักฐาน
export async function getSelfAssessment(req, res) {
    const { id } = req.params;

    try {
        const [rows] = await db.execute(
            "SELECT id, round_id, assessee_id, status, comment, total_score, submitted_at FROM assessments WHERE id = ? AND type = 'self'",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบแบบประเมิน',
                data: null
            });
        }

        const assessment = rows[0];

        if (assessment.assessee_id !== req.user.id) {
            return res.status(403).json({
                status: 'error',
                message: 'ไม่มีสิทธิ์เข้าถึงแบบประเมินนี้',
                data: null
            });
        }

        const indicators = await getRoundIndicators(assessment.round_id);

        const [scores] = await db.execute(
            'SELECT indicator_id, score, comment FROM assessment_scores WHERE assessment_id = ?',
            [id]
        );

        // หลักฐาน + ลายเซ็น (purpose = evidence | signature)
        const [files] = await db.execute(
            'SELECT id, purpose, file_name, mime_type, file_size, evidence_url FROM evidence_files WHERE assessment_id = ?',
            [id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลแบบประเมินสำเร็จ',
            data: {
                assessment: assessment,
                indicators: indicators,
                scores: scores,
                files: files
            }
        });
    } catch (err) {
        console.error('getSelfAssessment Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [PUT /api/assessments/self/:id] บันทึกคะแนนตนเองทีละหลายตัวชี้วัด (แก้ได้เฉพาะ draft/returned)
export async function saveSelfAssessment(req, res) {
    const { id } = req.params;
    const { scores, comment } = req.body;

    if (!Array.isArray(scores)) {
        return res.status(400).json({
            status: 'error',
            message: 'scores ต้องเป็น array',
            data: null
        });
    }

    try {
        const [rows] = await db.execute(
            "SELECT id, round_id, assessee_id, status FROM assessments WHERE id = ? AND type = 'self'",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบแบบประเมิน',
                data: null
            });
        }

        const assessment = rows[0];

        if (assessment.assessee_id !== req.user.id) {
            return res.status(403).json({
                status: 'error',
                message: 'ไม่มีสิทธิ์แก้ไขแบบประเมินนี้',
                data: null
            });
        }

        if (assessment.status !== 'draft' && assessment.status !== 'returned') {
            return res.status(400).json({
                status: 'error',
                message: 'ไม่สามารถแก้ไขแบบประเมินที่ส่งแล้ว',
                data: null
            });
        }

        for (const item of scores) {
            if (item.indicator_id === undefined || item.score === undefined) {
                return res.status(400).json({
                    status: 'error',
                    message: 'ข้อมูลคะแนนไม่ครบ',
                    data: null
                });
            }

            if (isNaN(Number(item.score))) {
                return res.status(400).json({
                    status: 'error',
                    message: 'คะแนนต้องเป็นตัวเลข',
                    data: null
                });
            }

            const [indicators] = await db.execute(
                `
                SELECT i.id, i.max_score
                FROM evaluation_indicators i
                JOIN evaluation_topics t ON i.topic_id = t.id
                WHERE i.id = ? AND t.round_id = ?
                `,
                [item.indicator_id, assessment.round_id]
            );

            if (indicators.length === 0) {
                return res.status(400).json({
                    status: 'error',
                    message: 'ไม่พบตัวชี้วัดในรอบประเมินนี้',
                    data: null
                });
            }

            if (Number(item.score) < 0 || Number(item.score) > Number(indicators[0].max_score)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'คะแนนต้องอยู่ระหว่าง 0 ถึงคะแนนเต็ม',
                    data: null
                });
            }

            await db.execute(
                `
                INSERT INTO assessment_scores (assessment_id, indicator_id, score, comment)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE score = VALUES(score), comment = VALUES(comment)
                `,
                [id, item.indicator_id, item.score, item.comment || null]
            );
        }

        await db.execute(
            'UPDATE assessments SET comment = ? WHERE id = ?',
            [comment || null, id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'บันทึกแบบประเมินสำเร็จ',
            data: {
                assessment_id: Number(id)
            }
        });
    } catch (err) {
        console.error('saveSelfAssessment Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/assessments/assigned] งานที่ฉันต้องประเมิน (type = evaluator, WHERE evaluator_id = ฉัน)
export async function getAssignedAssessments(req, res) {
    try {
        const [rows] = await db.execute(
            `
            SELECT a.id, a.round_id, a.assessee_id, a.status, a.total_score, a.submitted_at,
                   r.title AS round_title,
                   u.full_name AS assessee_name,
                   u.department AS assessee_department
            FROM assessments a
            JOIN evaluation_rounds r ON a.round_id = r.id
            JOIN users u ON a.assessee_id = u.id
            WHERE a.evaluator_id = ? AND a.type = 'evaluator'
            ORDER BY a.id DESC
            `,
            [req.user.id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลงานที่ต้องประเมินสำเร็จ',
            data: {
                assessments: rows
            }
        });
    } catch (err) {
        console.error('getAssignedAssessments Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/assessments/:id] ดูแบบประเมินใดก็ได้ — เจ้าของ หรือ staff (admin/hr/chair) เท่านั้น
export async function getAssessment(req, res) {
    const { id } = req.params;

    try {
        const [rows] = await db.execute(
            'SELECT id, round_id, assessee_id, evaluator_id, type, status, comment, total_score, submitted_at FROM assessments WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบแบบประเมิน',
                data: null
            });
        }

        const assessment = rows[0];
        let isOwner = assessment.assessee_id === req.user.id || assessment.evaluator_id === req.user.id;
        const isStaff = ['admin', 'hr', 'chair'].includes(req.user.role);

        if (!isOwner && !isStaff && assessment.type === 'self') {
            const [assignments] = await db.execute(
                'SELECT id FROM evaluator_assignments WHERE round_id = ? AND assessee_id = ? AND evaluator_id = ?',
                [assessment.round_id, assessment.assessee_id, req.user.id]
            );

            if (assignments.length > 0) {
                isOwner = true;
            }
        }

        if (!isOwner && !isStaff) {
            return res.status(403).json({
                status: 'error',
                message: 'ไม่มีสิทธิ์เข้าถึงแบบประเมินนี้',
                data: null
            });
        }

        const indicators = await getRoundIndicators(assessment.round_id);

        const [scores] = await db.execute(
            'SELECT indicator_id, score, comment FROM assessment_scores WHERE assessment_id = ?',
            [id]
        );

        // หลักฐาน + ลายเซ็น (purpose = evidence | signature)
        const [files] = await db.execute(
            'SELECT id, purpose, file_name, mime_type, file_size, evidence_url FROM evidence_files WHERE assessment_id = ?',
            [id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลแบบประเมินสำเร็จ',
            data: {
                assessment: assessment,
                indicators: indicators,
                scores: scores,
                files: files
            }
        });
    } catch (err) {
        console.error('getAssessment Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST/PUT /api/assessments/:id/score] ให้/แก้คะแนน 1 ตัวชี้วัด — score ต้องไม่เกิน max_score
export async function saveScore(req, res) {
    const { id } = req.params;
    const { indicator_id, score, comment } = req.body;

    if (indicator_id === undefined || score === undefined) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อน indicator_id และ score',
            data: null
        });
    }

    if (isNaN(Number(score))) {
        return res.status(400).json({
            status: 'error',
            message: 'คะแนนต้องเป็นตัวเลข',
            data: null
        });
    }

    try {
        const [rows] = await db.execute(
            "SELECT id, round_id, evaluator_id, status FROM assessments WHERE id = ? AND type = 'evaluator'",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบแบบประเมิน',
                data: null
            });
        }

        const assessment = rows[0];

        if (assessment.evaluator_id !== req.user.id) {
            return res.status(403).json({
                status: 'error',
                message: 'คุณไม่ใช่ผู้ประเมินในแบบประเมินนี้',
                data: null
            });
        }

        if (assessment.status !== 'draft' && assessment.status !== 'returned') {
            return res.status(400).json({
                status: 'error',
                message: 'ไม่สามารถแก้ไขแบบประเมินที่ส่งแล้ว',
                data: null
            });
        }

        const [indicators] = await db.execute(
            `
            SELECT i.id, i.max_score
            FROM evaluation_indicators i
            JOIN evaluation_topics t ON i.topic_id = t.id
            WHERE i.id = ? AND t.round_id = ?
            `,
            [indicator_id, assessment.round_id]
        );

        if (indicators.length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ไม่พบตัวชี้วัดในรอบประเมินนี้',
                data: null
            });
        }

        if (Number(score) < 0 || Number(score) > Number(indicators[0].max_score)) {
            return res.status(400).json({
                status: 'error',
                message: 'คะแนนต้องอยู่ระหว่าง 0 ถึงคะแนนเต็ม',
                data: null
            });
        }

        await db.execute(
            `
            INSERT INTO assessment_scores (assessment_id, indicator_id, score, comment)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE score = VALUES(score), comment = VALUES(comment)
            `,
            [id, indicator_id, score, comment || null]
        );

        return res.status(200).json({
            status: 'success',
            message: 'บันทึกคะแนนสำเร็จ',
            data: {
                assessment_id: Number(id),
                indicator_id: Number(indicator_id),
                score: Number(score)
            }
        });
    } catch (err) {
        console.error('saveScore Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/assessments/:id/submit] ส่งแบบประเมิน
// ต้องให้คะแนนครบทุกตัวชี้วัด → คำนวณ total_score → เปลี่ยนสถานะเป็น submitted
export async function submitAssessment(req, res) {
    const { id } = req.params;

    try {
        const [rows] = await db.execute(
            'SELECT id, round_id, assessee_id, evaluator_id, assignment_id, type, status FROM assessments WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบแบบประเมิน',
                data: null
            });
        }

        const assessment = rows[0];
        const isOwner = assessment.assessee_id === req.user.id || assessment.evaluator_id === req.user.id;

        if (!isOwner) {
            return res.status(403).json({
                status: 'error',
                message: 'ไม่มีสิทธิ์ส่งแบบประเมินนี้',
                data: null
            });
        }

        if (assessment.status !== 'draft' && assessment.status !== 'returned') {
            return res.status(400).json({
                status: 'error',
                message: 'ไม่สามารถส่งแบบประเมินซ้ำได้',
                data: null
            });
        }

        // ต้องมีจำนวนคะแนนครบทุกตัวชี้วัดของรอบ (นับคะแนน >= นับตัวชี้วัด)
        const [indicatorCount] = await db.execute(
            `
            SELECT COUNT(*) AS total
            FROM evaluation_indicators i
            JOIN evaluation_topics t ON i.topic_id = t.id
            WHERE t.round_id = ?
            `,
            [assessment.round_id]
        );

        const [scoreCount] = await db.execute(
            'SELECT COUNT(*) AS total FROM assessment_scores WHERE assessment_id = ?',
            [id]
        );

        if (Number(scoreCount[0].total) < Number(indicatorCount[0].total)) {
            return res.status(400).json({
                status: 'error',
                message: 'กรุณาให้คะแนนให้ครบทุกตัวชี้วัด',
                data: null
            });
        }

        const [scores] = await db.execute(
            `
            SELECT s.score, i.max_score, i.weight
            FROM assessment_scores s
            JOIN evaluation_indicators i ON s.indicator_id = i.id
            WHERE s.assessment_id = ?
            `,
            [id]
        );

        let total = 0;

        // สูตรคะแนน: weighted = (score / max_score) * weight แล้วรวมทุกตัวชี้วัด
        for (const item of scores) {
            total += (Number(item.score) / Number(item.max_score)) * Number(item.weight);
        }

        total = Number(total.toFixed(2));

        await db.execute(
            "UPDATE assessments SET status = 'submitted', total_score = ?, submitted_at = NOW() WHERE id = ?",
            [total, id]
        );

        // อัปเดตสถานะ assignment ตามไปด้วย (ใช้ติดตามความคืบหน้าของกรรมการแต่ละคน)
        if (assessment.type === 'evaluator' && assessment.assignment_id) {
            await db.execute(
                "UPDATE evaluator_assignments SET status = 'submitted' WHERE id = ?",
                [assessment.assignment_id]
            );
        }

        return res.status(200).json({
            status: 'success',
            message: 'ส่งแบบประเมินสำเร็จ',
            data: {
                assessment_id: Number(id),
                total_score: total
            }
        });
    } catch (err) {
        console.error('submitAssessment Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
