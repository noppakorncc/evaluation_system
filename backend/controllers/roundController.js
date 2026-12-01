// backend/controllers/roundController.js

import db from '../config/database.js';

// [GET /api/rounds] ดูรอบประเมินทั้งหมด (ใหม่สุดก่อน)
export async function getRounds(req, res) {
    try {
        const [rows] = await db.execute(
            'SELECT id, title, start_date, end_date, is_open FROM evaluation_rounds ORDER BY id DESC'
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลรอบประเมินสำเร็จ',
            data: {
                rounds: rows
            }
        });
    } catch (err) {
        console.error('getRounds Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/rounds/:id] ดูรอบประเมิน 1 รอบ
export async function getRound(req, res) {
    const { id } = req.params;

    try {
        const [rows] = await db.execute(
            'SELECT id, title, start_date, end_date, is_open FROM evaluation_rounds WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบรอบประเมิน',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลสำเร็จ',
            data: {
                round: rows[0]
            }
        });
    } catch (err) {
        console.error('getRound Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/rounds] สร้างรอบใหม่ — is_open เริ่มที่ 0 (ปิดไว้ก่อน)
export async function createRound(req, res) {
    const { title, start_date, end_date } = req.body;

    if (!title || !start_date || !end_date) {
        return res.status(400).json({
            status: 'error',
            message: 'กรอกข้อมูลให้ครบ',
            data: null
        });
    }

    // เทียบ string ของวันที่รูปแบบ YYYY-MM-DD ได้เลย
    if (start_date > end_date) {
        return res.status(400).json({
            status: 'error',
            message: 'start_date ต้องไม่มากกว่า end_date',
            data: null
        });
    }

    try {
        const [result] = await db.execute(
            'INSERT INTO evaluation_rounds (title, start_date, end_date, is_open) VALUES (?, ?, ?, 0)',
            [title, start_date, end_date]
        );

        return res.status(201).json({
            status: 'success',
            message: 'สร้างรอบประเมินสำเร็จ',
            data: {
                round: {
                    id: result.insertId,
                    title: title,
                    start_date: start_date,
                    end_date: end_date,
                    is_open: 0
                }
            }
        });
    } catch (err) {
        console.error('createRound Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [PUT /api/rounds/:id] แก้ไขรอบ (ไม่แตะ is_open — ใช้ PATCH /open)
export async function updateRound(req, res) {
    const { id } = req.params;
    const { title, start_date, end_date } = req.body;

    if (!title || !start_date || !end_date) {
        return res.status(400).json({
            status: 'error',
            message: 'กรอกข้อมูลให้ครบ',
            data: null
        });
    }

    if (start_date > end_date) {
        return res.status(400).json({
            status: 'error',
            message: 'start_date ต้องไม่มากกว่า end_date',
            data: null
        });
    }

    try {
        const [result] = await db.execute(
            'UPDATE evaluation_rounds SET title = ?, start_date = ?, end_date = ? WHERE id = ?',
            [title, start_date, end_date, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบรอบประเมิน',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'แก้ไขรอบประเมินสำเร็จ',
            data: {
                round: {
                    id: Number(id),
                    title: title,
                    start_date: start_date,
                    end_date: end_date
                }
            }
        });
    } catch (err) {
        console.error('updateRound Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [PATCH /api/rounds/:id/open] เปิด/ปิดรอบ
// เปิดได้ต้องผ่าน 3 เงื่อนไข: วันนี้อยู่ในช่วงรอบ, มีตัวชี้วัดอย่างน้อย 1 ตัว, น้ำหนักรวม = 100
export async function openRound(req, res) {
    const { id } = req.params;
    const isOpen = Number(req.body.is_open);

    if (isOpen !== 0 && isOpen !== 1) {
        return res.status(400).json({
            status: 'error',
            message: 'is_open ต้องเป็น 0 หรือ 1',
            data: null
        });
    }

    try {
        const [rows] = await db.execute(
            'SELECT start_date, end_date FROM evaluation_rounds WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบรอบประเมิน',
                data: null
            });
        }

        if (isOpen === 1) {
            // เงื่อนไขที่ 1: วันนี้ต้องอยู่ในช่วง start_date - end_date
            const today = new Date().toISOString().slice(0, 10);

            if (today < rows[0].start_date || today > rows[0].end_date) {
                return res.status(400).json({
                    status: 'error',
                    message: 'ยังไม่ถึงหรือหมดเขตรอบประเมิน',
                    data: null
                });
            }

            // เงื่อนไขที่ 2-3: นับตัวชี้วัดทั้งรอบ + รวมน้ำหนัก (SUM) ในคำสั่งเดียว
            const [summary] = await db.execute(
                `
                SELECT COUNT(*) AS total, COALESCE(SUM(i.weight), 0) AS weight_sum
                FROM evaluation_indicators i
                JOIN evaluation_topics t ON i.topic_id = t.id
                WHERE t.round_id = ?
                `,
                [id]
            );

            if (Number(summary[0].total) === 0) {
                return res.status(400).json({
                    status: 'error',
                    message: 'ยังไม่มีตัวชี้วัดในรอบประเมินนี้',
                    data: null
                });
            }

            if (Number(summary[0].weight_sum) !== 100) {
                return res.status(400).json({
                    status: 'error',
                    message: 'น้ำหนักตัวชี้วัดรวมกันต้องเท่ากับ 100',
                    data: null
                });
            }
        }

        await db.execute(
            'UPDATE evaluation_rounds SET is_open = ? WHERE id = ?',
            [isOpen, id]
        );

        return res.status(200).json({
            status: 'success',
            message: isOpen === 1 ? 'เปิดรอบประเมินสำเร็จ' : 'ปิดรอบประเมินสำเร็จ',
            data: {
                round: {
                    id: Number(id),
                    is_open: isOpen
                }
            }
        });
    } catch (err) {
        console.error('openRound Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [DELETE /api/rounds/:id] ลบรอบ — topics / indicators / assessments ถูกลบตาม CASCADE
export async function deleteRound(req, res) {
    const { id } = req.params;

    try {
        const [result] = await db.execute(
            'DELETE FROM evaluation_rounds WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบรอบประเมิน',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'ลบรอบประเมินสำเร็จ',
            data: null
        });
    } catch (err) {
        console.error('deleteRound Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
