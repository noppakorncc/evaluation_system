// backend/controllers/uploadController.js

import db from '../config/database.js';

// [POST /api/upload] แนบหลักฐาน — ส่งไฟล์ (form-data) หรือ evidence_url (JSON) อย่างใดอย่างหนึ่ง
// purpose: evidence = หลักฐาน, signature = ลายเซ็น ; แนบกับ assessment ได้เฉพาะเจ้าของแบบประเมิน
export async function uploadFile(req, res) {
    try {
        const { assessment_id, evidence_url, purpose } = req.body;
        const kind = purpose || 'evidence';   // evidence | signature

        if (!['evidence', 'signature'].includes(kind)) {
            return res.status(400).json({
                status: 'error',
                message: 'purpose ต้องเป็น evidence หรือ signature',
                data: null
            });
        }

        if (!req.file && !evidence_url) {
            return res.status(400).json({
                status: 'error',
                message: 'กรุณาแนบไฟล์หรือส่ง evidence_url',
                data: null
            });
        }

        if (assessment_id) {
            // ตรวจว่าเป็นเจ้าของแบบประเมิน (ผู้ถูกประเมิน หรือผู้ประเมินของแบบนี้)
            const [rows] = await db.execute(
                'SELECT id, assessee_id, evaluator_id FROM assessments WHERE id = ?',
                [assessment_id]
            );

            if (rows.length === 0) {
                return res.status(404).json({
                    status: 'error',
                    message: 'ไม่พบแบบประเมิน',
                    data: null
                });
            }

            const assessment = rows[0];

            if (assessment.assessee_id !== req.user.id && assessment.evaluator_id !== req.user.id) {
                return res.status(403).json({
                    status: 'error',
                    message: 'ไม่มีสิทธิ์แนบไฟล์ในแบบประเมินนี้',
                    data: null
                });
            }
        }

        // ถ้ามีไฟล์เก็บ file_data (BLOB) ถ้าเป็นลิงก์เก็บ evidence_url — ช่องที่ไม่มีค่าเป็น null
        const [result] = await db.execute(
            `INSERT INTO evidence_files
             (user_id, assessment_id, purpose, file_name, mime_type, file_size, file_data, evidence_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                assessment_id || null,
                kind,
                req.file ? req.file.originalname : 'ลิงก์หลักฐาน',
                req.file ? req.file.mimetype : null,
                req.file ? req.file.size : null,
                req.file ? req.file.buffer : null,
                evidence_url || null
            ]
        );

        return res.status(201).json({
            status: 'success',
            message: 'uploadFile Successfully',
            data: {
                file_id: result.insertId,
                purpose: kind,
                file_name: req.file ? req.file.originalname : null,
                mime_type: req.file ? req.file.mimetype : null,
                file_size: req.file ? req.file.size : null,
                evidence_url: evidence_url || null
            }
        });
    } catch (err) {
        console.error('uploadFile Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/upload/:id] ดาวน์โหลดไฟล์ / ดูลิงก์ — ต้องเป็นเจ้าของหรือมีสิทธิ์ในแบบประเมินนั้น
export async function getFile(req, res) {
    try {
        const [rows] = await db.execute(
            'SELECT id, user_id, assessment_id, purpose, file_name, mime_type, file_data, evidence_url FROM evidence_files WHERE id = ?',
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'file not found',
                data: null
            });
        }

        const file = rows[0];
        let allowed = file.user_id === req.user.id || ['admin', 'hr', 'chair'].includes(req.user.role);

        if (!allowed && file.assessment_id) {
            const [assessments] = await db.execute(
                'SELECT round_id, assessee_id, evaluator_id, type FROM assessments WHERE id = ?',
                [file.assessment_id]
            );

            if (assessments.length > 0) {
                const assessment = assessments[0];

                if (
                    assessment.assessee_id === req.user.id ||
                    assessment.evaluator_id === req.user.id
                ) {
                    allowed = true;
                }

                if (!allowed && assessment.type === 'self') {
                    const [assignments] = await db.execute(
                        'SELECT id FROM evaluator_assignments WHERE round_id = ? AND assessee_id = ? AND evaluator_id = ?',
                        [assessment.round_id, assessment.assessee_id, req.user.id]
                    );

                    if (assignments.length > 0) {
                        allowed = true;
                    }
                }
            }
        }

        if (!allowed) {
            return res.status(403).json({
                status: 'error',
                message: 'ไม่มีสิทธิ์เข้าถึงไฟล์นี้',
                data: null
            });
        }

        // ถ้าเป็นลิงก์ ไม่มีไฟล์ ให้ส่ง URL กลับเป็น JSON
        if (file.evidence_url) {
            return res.status(200).json({
                status: 'success',
                message: 'ดึงลิงก์หลักฐานสำเร็จ',
                data: {
                    file_id: file.id,
                    purpose: file.purpose,
                    evidence_url: file.evidence_url
                }
            });
        }

        const safeName = file.file_name.replace(/"/g, '');

        res.setHeader('Content-Type', file.mime_type);
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');

        return res.send(file.file_data);
    } catch (err) {
        console.error('getFile Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
