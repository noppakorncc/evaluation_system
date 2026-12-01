// backend/controllers/indicatorController.js

import db from '../config/database.js';

// รายชื่อ column ของตัวชี้วัด (ใช้ซ้ำทุก endpoint)
const COLUMNS = 'id, topic_id, title, description, max_score, weight, scale_type, level1_desc, level2_desc, level3_desc, level4_desc, required_evidence';

// [GET /api/indicators?topic_id=] ดูตัวชี้วัด — ถ้าไม่ส่ง topic_id จะได้ทั้งหมด
export async function getIndicators(req, res) {
    const { topic_id } = req.query;

    try {
        const [rows] = topic_id
            ? await db.execute(
                `SELECT ${COLUMNS} FROM evaluation_indicators WHERE topic_id = ? ORDER BY id`,
                [topic_id]
            )
            : await db.execute(
                `SELECT ${COLUMNS} FROM evaluation_indicators ORDER BY id`
            );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลตัวชี้วัดสำเร็จ',
            data: {
                indicators: rows
            }
        });
    } catch (err) {
        console.error('getIndicators Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/indicators] สร้างตัวชี้วัด — weight รวมทั้งรอบต้องเท่ากับ 100 ก่อนเปิดรอบ
export async function createIndicator(req, res) {
    const {
        topic_id, title, description, max_score, weight,
        scale_type, level1_desc, level2_desc, level3_desc, level4_desc, required_evidence
    } = req.body;

    if (!topic_id || !title || max_score === undefined || weight === undefined) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อน topic_id, title, max_score และ weight',
            data: null
        });
    }

    if (Number(max_score) <= 0) {
        return res.status(400).json({
            status: 'error',
            message: 'max_score ต้องมากกว่า 0',
            data: null
        });
    }

    if (Number(weight) < 0 || Number(weight) > 100) {
        return res.status(400).json({
            status: 'error',
            message: 'weight ต้องอยู่ระหว่าง 0 ถึง 100',
            data: null
        });
    }

    // scale_type: score = คะแนนอิสระ, scale4 = สเกล 1-4, yes_no = มี/ไม่มี
    const type = scale_type || 'score';
    const needMax = { score: null, scale4: 4, yes_no: 1 };

    if (!(type in needMax) || (needMax[type] && Number(max_score) !== needMax[type])) {
        return res.status(400).json({
            status: 'error',
            message: 'scale_type ไม่ถูกต้อง (score | scale4 ต้อง max_score=4 | yes_no ต้อง max_score=1)',
            data: null
        });
    }

    try {
        const [topics] = await db.execute(
            'SELECT id FROM evaluation_topics WHERE id = ?',
            [topic_id]
        );

        if (topics.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบหัวข้อประเมิน',
                data: null
            });
        }

        const [result] = await db.execute(
            `INSERT INTO evaluation_indicators
             (topic_id, title, description, max_score, weight, scale_type, level1_desc, level2_desc, level3_desc, level4_desc, required_evidence)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                topic_id, title, description || null, max_score, weight, type,
                level1_desc || null, level2_desc || null, level3_desc || null, level4_desc || null, required_evidence || null
            ]
        );

        return res.status(201).json({
            status: 'success',
            message: 'สร้างตัวชี้วัดสำเร็จ',
            data: {
                indicator: {
                    id: result.insertId,
                    topic_id: topic_id,
                    title: title,
                    description: description || null,
                    max_score: Number(max_score),
                    weight: Number(weight),
                    scale_type: type,
                    level1_desc: level1_desc || null,
                    level2_desc: level2_desc || null,
                    level3_desc: level3_desc || null,
                    level4_desc: level4_desc || null,
                    required_evidence: required_evidence || null
                }
            }
        });
    } catch (err) {
        console.error('createIndicator Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [PUT /api/indicators/:id] แก้ไขตัวชี้วัด (ส่งค่ามาใหม่ทั้งชุด)
export async function updateIndicator(req, res) {
    const { id } = req.params;
    const {
        title, description, max_score, weight,
        scale_type, level1_desc, level2_desc, level3_desc, level4_desc, required_evidence
    } = req.body;

    if (!title || max_score === undefined || weight === undefined) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อน title, max_score และ weight',
            data: null
        });
    }

    if (Number(max_score) <= 0) {
        return res.status(400).json({
            status: 'error',
            message: 'max_score ต้องมากกว่า 0',
            data: null
        });
    }

    if (Number(weight) < 0 || Number(weight) > 100) {
        return res.status(400).json({
            status: 'error',
            message: 'weight ต้องอยู่ระหว่าง 0 ถึง 100',
            data: null
        });
    }

    const type = scale_type || 'score';
    const needMax = { score: null, scale4: 4, yes_no: 1 };

    if (!(type in needMax) || (needMax[type] && Number(max_score) !== needMax[type])) {
        return res.status(400).json({
            status: 'error',
            message: 'scale_type ไม่ถูกต้อง (score | scale4 ต้อง max_score=4 | yes_no ต้อง max_score=1)',
            data: null
        });
    }

    try {
        const [result] = await db.execute(
            `UPDATE evaluation_indicators
             SET title = ?, description = ?, max_score = ?, weight = ?, scale_type = ?,
                 level1_desc = ?, level2_desc = ?, level3_desc = ?, level4_desc = ?, required_evidence = ?
             WHERE id = ?`,
            [
                title, description || null, max_score, weight, type,
                level1_desc || null, level2_desc || null, level3_desc || null, level4_desc || null, required_evidence || null,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบตัวชี้วัด',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'แก้ไขตัวชี้วัดสำเร็จ',
            data: {
                indicator: {
                    id: Number(id),
                    title: title,
                    description: description || null,
                    max_score: Number(max_score),
                    weight: Number(weight),
                    scale_type: type,
                    level1_desc: level1_desc || null,
                    level2_desc: level2_desc || null,
                    level3_desc: level3_desc || null,
                    level4_desc: level4_desc || null,
                    required_evidence: required_evidence || null
                }
            }
        });
    } catch (err) {
        console.error('updateIndicator Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [DELETE /api/indicators/:id] ลบตัวชี้วัด — คะแนนที่เคยให้ไว้ถูกลบตาม CASCADE
export async function deleteIndicator(req, res) {
    const { id } = req.params;

    try {
        const [result] = await db.execute(
            'DELETE FROM evaluation_indicators WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบตัวชี้วัด',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'ลบตัวชี้วัดสำเร็จ',
            data: null
        });
    } catch (err) {
        console.error('deleteIndicator Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
