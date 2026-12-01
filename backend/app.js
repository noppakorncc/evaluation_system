// backend/app.js

import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import roundRoutes from './routes/roundRoutes.js';
import topicRoutes from './routes/topicRoutes.js';
import indicatorRoutes from './routes/indicatorRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import assessmentRoutes from './routes/assessmentRoutes.js';
import approvalRoutes from './routes/approvalRoutes.js';
import resultRoutes from './routes/resultRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';

const app = express();

// body parser สำหรับ JSON + เปิด CORS ให้ frontend เรียกได้
app.use(express.json());
app.use(cors());

// ผูก route ทั้งหมด — 1 ไฟล์ route = 1 กลุ่ม endpoint
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rounds', roundRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/indicators', indicatorRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/approvals', approvalRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/upload', uploadRoutes);

// [GET /] health check — ใช้ทดสอบว่า server ยังทำงาน
app.get('/', (req, res) => {
    return res.status(200).json({
        status: 'success',
        message: 'Server is running',
        data: {
            uptime: process.uptime(),
            timestamp: new Date().toDateString()
        }
    });
});

// path ที่ไม่มีในระบบ → 404 JSON (ไม่ให้ Express ตอบ HTML)
app.use((req, res) => {
    return res.status(404).json({
        status: 'error',
        message: 'Route Not Found',
        data: null
    });
});

// error handler กลาง — ดัก error จาก multer (ไฟล์ใหญ่/ชนิดไฟล์ผิด) และ error ที่หลุดมา
app.use((err, req, res, next) => {
    console.error('Server Error: ', err.code || err.message);

    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
            status: 'error',
            message: 'ไฟล์มีขนาดเกิน 5 MB',
            data: null
        });
    }

    if (err.message && err.message.includes('Only PDF')) {
        return res.status(400).json({
            status: 'error',
            message: 'รองรับเฉพาะไฟล์ PDF, JPG, JPEG, PNG',
            data: null
        });
    }

    return res.status(500).json({
        status: 'error',
        message: 'Internal Server Error',
        data: null
    });
});

export default app;
