// backend/controllers/authController.js

import db from '../config/database.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// [POST /api/auth/register] สมัครสมาชิกใหม่ — role เริ่มต้นเป็น assessee เสมอ
export async function register(req, res) {
    const { email, password, full_name, department } = req.body;

    if (!email || !password || !full_name || !department) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อนข้อมูลให้ครบ',
            data: null
        });
    }

    try {
        // ตรวจ email ซ้ำก่อน (UNIQUE ใน DB จะกันอีกชั้น)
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

        // เข้ารหัสรหัสผ่านด้วย bcrypt (ห้ามเก็บ plain text)
        const passwordHash = await bcrypt.hash(password, 10);

        const [result] = await db.execute(
            'INSERT INTO users (email, password_hash, full_name, department, role) VALUES (?, ?, ?, ?, ?)',
            [email, passwordHash, full_name, department, 'assessee']
        );

        return res.status(201).json({
            status: 'success',
            message: 'Register Successfully',
            data: {
                user: {
                    id: result.insertId,
                    email: email,
                    full_name: full_name,
                    department: department,
                    role: 'assessee'
                }
            }
        });
    } catch (err) {
        console.error('Register Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [POST /api/auth/login] เข้าสู่ระบบ → ตรวจ bcrypt แล้วออก JWT (อายุ 24 ชม.)
export async function login(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            status: 'error',
            message: 'ป้อนข้อมูลให้ครบ',
            data: null
        });
    }

    try {
        // ต้อง SELECT password_hash มาด้วยเพื่อเทียบรหัส
        const [rows] = await db.execute(
            'SELECT id, email, password_hash, full_name, department, role FROM users WHERE email = ?',
            [email]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                status: 'error',
                message: 'email or password is incorrect',
                data: null
            });
        }

        const user = rows[0];
        const isValid = await bcrypt.compare(password, user.password_hash);

        if (!isValid) {
            return res.status(401).json({
                status: 'error',
                message: 'email or password is incorrect',
                data: null
            });
        }

        // ฝัง id / email / role ลง token → middleware ใช้ req.user.role ตรวจสิทธิ์
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        return res.status(200).json({
            status: 'success',
            message: 'Login Successfully',
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    full_name: user.full_name,
                    department: user.department,
                    role: user.role
                },
                jwt_token: {
                    token: token
                }
            }
        });
    } catch (err) {
        console.error('Login Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [GET /api/auth/me] ดูข้อมูลของตัวเอง — ใช้ id จาก token ไม่รับ id จาก client
export async function getMe(req, res) {
    try {
        const [rows] = await db.execute(
            'SELECT id, email, full_name, department, role FROM users WHERE id = ?',
            [req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'user not found',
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
        console.error('getMe Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};

// [PUT /api/auth/profile] แก้ชื่อและแผนกของตัวเอง (แก้ role ไม่ได้)
export async function updateProfile(req, res) {
    const { full_name, department } = req.body;

    if (!full_name || !department) {
        return res.status(400).json({
            status: 'error',
            message: 'กรุณาป้อนข้อมูลให้ครบ',
            data: null
        });
    }

    try {
        const [result] = await db.execute(
            'UPDATE users SET full_name = ?, department = ? WHERE id = ?',
            [full_name, department, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'user not found',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Update Profile Successfully',
            data: {
                full_name: full_name,
                department: department
            }
        });
    } catch (err) {
        console.error('updateProfile Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
