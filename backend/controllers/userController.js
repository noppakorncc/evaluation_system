// backend/controllers/userController.js

import db from '../config/database.js';
import bcrypt from 'bcryptjs';

// 5 บทบาทที่ระบบรองรับ — 1 คนมีได้ 1 บทบาท
const ROLES = ['admin', 'hr', 'assessee', 'evaluator', 'chair'];

// [GET /api/users] ดูบุคลากรทั้งหมด — admin, hr เท่านั้น
export async function getUsers(req, res) {
    try {
        const [rows] = await db.execute(
            'SELECT id, email, full_name, department, role FROM users ORDER BY id'
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลบุคลากรสำเร็จ',
            data: {
                users: rows
            }
        });
    } catch (err) {
        console.error('getUsers Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/users/:id] ดูบุคลากร 1 คน
export async function getUser(req, res) {
    const { id } = req.params;

    try {
        const [rows] = await db.execute(
            'SELECT id, email, full_name, department, role FROM users WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบบุคลากร',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลสำเร็จ',
            data: {
                user: rows[0]
            }
        });
    } catch (err) {
        console.error('getUser Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/users] เพิ่มบุคลากร (admin เท่านั้น) — ต้องระบุ role ให้ถูก
export async function createUser(req, res) {
    const { email, password, full_name, department, role } = req.body;

    if (!email || !password || !full_name || !department || !role) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อนข้อมูลให้ครบ',
            data: null
        });
    }

    if (!ROLES.includes(role)) {
        return res.status(400).json({
            status: 'error',
            message: 'role ไม่ถูกต้อง',
            data: null
        });
    }

    try {
        const [rows] = await db.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (rows.length > 0) {
            return res.status(409).json({
                status: 'error',
                message: 'email already exists',
                data: null
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const [result] = await db.execute(
            'INSERT INTO users (email, password_hash, full_name, department, role) VALUES (?, ?, ?, ?, ?)',
            [email, passwordHash, full_name, department, role]
        );

        return res.status(201).json({
            status: 'success',
            message: 'สร้างบุคลากรสำเร็จ',
            data: {
                user: {
                    id: result.insertId,
                    email: email,
                    full_name: full_name,
                    department: department,
                    role: role
                }
            }
        });
    } catch (err) {
        console.error('createUser Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [PUT /api/users/:id] แก้ชื่อ / แผนก / role
export async function updateUser(req, res) {
    const { id } = req.params;
    const { full_name, department, role } = req.body;

    if (!full_name || !department || !role) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อนข้อมูลให้ครบ',
            data: null
        });
    }

    if (!ROLES.includes(role)) {
        return res.status(400).json({
            status: 'error',
            message: 'role ไม่ถูกต้อง',
            data: null
        });
    }

    try {
        const [result] = await db.execute(
            'UPDATE users SET full_name = ?, department = ?, role = ? WHERE id = ?',
            [full_name, department, role, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบบุคลากร',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'แก้ไขข้อมูลบุคลากรสำเร็จ',
            data: {
                user: {
                    id: Number(id),
                    full_name: full_name,
                    department: department,
                    role: role
                }
            }
        });
    } catch (err) {
        console.error('updateUser Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [DELETE /api/users/:id] ลบผู้ใช้ — ข้อมูลที่อ้างถึงจะถูกลบตาม FK (ON DELETE CASCADE)
export async function deleteUser(req, res) {
    const { id } = req.params;

    try {
        const [result] = await db.execute(
            'DELETE FROM users WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบบุคลากร',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Delete Successfully',
            data: null
        });
    } catch (err) {
        console.error('deleteUser Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
