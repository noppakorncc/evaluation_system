// backend/controllers/topicController.js

import db from '../config/database.js';

// [GET /api/topics?round_id=] ดูหัวข้อประเมิน (กรองตามรอบได้)
export async function getTopics(req, res) {
    const { round_id } = req.query;

    try {
        const [rows] = round_id
            ? await db.execute(
                'SELECT id, round_id, title, description FROM evaluation_topics WHERE round_id = ? ORDER BY id',
                [round_id]
            )
            : await db.execute(
                'SELECT id, round_id, title, description FROM evaluation_topics ORDER BY id'
            );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลหัวข้อประเมินสำเร็จ',
            data: {
                topics: rows
            }
        });
    } catch (err) {
        console.error('getTopics Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/topics] สร้างหัวข้อในรอบ — ต้องมี round_id ที่มีอยู่จริง
export async function createTopic(req, res) {
    const { round_id, title, description } = req.body;

    if (!round_id || !title) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อน round_id และ title',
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

        const [result] = await db.execute(
            'INSERT INTO evaluation_topics (round_id, title, description) VALUES (?, ?, ?)',
            [round_id, title, description || null]
        );

        return res.status(201).json({
            status: 'success',
            message: 'สร้างหัวข้อประเมินสำเร็จ',
            data: {
                topic: {
                    id: result.insertId,
                    round_id: round_id,
                    title: title,
                    description: description || null
                }
            }
        });
    } catch (err) {
        console.error('createTopic Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [PUT /api/topics/:id] แก้ชื่อ/รายละเอียดหัวข้อ
export async function updateTopic(req, res) {
    const { id } = req.params;
    const { title, description } = req.body;

    if (!title) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อน title',
            data: null
        });
    }

    try {
        const [result] = await db.execute(
            'UPDATE evaluation_topics SET title = ?, description = ? WHERE id = ?',
            [title, description || null, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบหัวข้อประเมิน',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'แก้ไขหัวข้อประเมินสำเร็จ',
            data: {
                topic: {
                    id: Number(id),
                    title: title,
                    description: description || null
                }
            }
        });
    } catch (err) {
        console.error('updateTopic Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [DELETE /api/topics/:id] ลบหัวข้อ — ตัวชี้วัดในหัวข้อนี้ถูกลบตาม CASCADE
export async function deleteTopic(req, res) {
    const { id } = req.params;

    try {
        const [result] = await db.execute(
            'DELETE FROM evaluation_topics WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบหัวข้อประเมิน',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'ลบหัวข้อประเมินสำเร็จ',
            data: null
        });
    } catch (err) {
        console.error('deleteTopic Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
