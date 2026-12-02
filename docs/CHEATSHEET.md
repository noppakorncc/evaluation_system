# CHEATSHEET — สรุปสำหรับจำก่อนแข่งขัน

## 1. ตาราง SQL (8 ตาราง)

| ตาราง | Column หลัก |
|---|---|
| `users` | id, email, password_hash, full_name, department, role |
| `evaluation_rounds` | id, title, start_date, end_date, is_open |
| `evaluation_topics` | id, round_id, title, description |
| `evaluation_indicators` | id, topic_id, title, description, max_score, weight, scale_type, level1_desc…level4_desc, required_evidence |
| `evaluator_assignments` | id, round_id, assessee_id, evaluator_id, committee_role, status |
| `assessments` | id, round_id, assessee_id, evaluator_id, assignment_id, type, status, comment, total_score, submitted_at, approved_at, approver_id, approver_comment |
| `assessment_scores` | id, assessment_id, indicator_id, score, comment |
| `evidence_files` | id, user_id, assessment_id, purpose, file_name, mime_type, file_size, file_data, evidence_url |

ความสัมพันธ์:

```
rounds → topics → indicators
rounds → assignments → assessments (type=evaluator)
users(assessee) → assessments (type=self)
assessments → assessment_scores → indicators
assessments → evidence_files
```

## 2. Role และสิทธิ์

| Role | ทำอะไร |
|---|---|
| `admin` | จัดการทุกอย่าง |
| `hr` | จัดการรอบ/หัวข้อ/ตัวชี้วัด/มอบหมาย |
| `assessee` | ประเมินตนเอง + ดูผลตัวเอง |
| `evaluator` | ประเมินคนที่ได้รับมอบหมาย |
| `chair` | อนุมัติ/ส่งกลับ |

## 3. Response มาตรฐาน (มีแค่ 2 แบบ)

```javascript
// สำเร็จ
return res.status(200).json({
    status: 'success',
    message: '...',
    data: { ... }
});

// ผิดพลาด
return res.status(500).json({
    status: 'error',
    message: 'Internal Server Error',
    data: null
});
```

## 4. โครง Controller (จำแค่ 1 pattern)

```javascript
import db from '../config/database.js';

export async function getSomething(req, res) {
    try {
        const [rows] = await db.execute(
            'SELECT ... FROM ... WHERE id = ?',
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'ไม่พบข้อมูล',
                data: null
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลสำเร็จ',
            data: { item: rows[0] }
        });
    } catch (err) {
        console.error('getSomething Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
```

## 5. โครง Route (จำแค่ 1 pattern)

```javascript
import { Router } from 'express';
import { getSomething, createSomething } from '../controllers/somethingController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.get('/', auth, getSomething);
router.post('/', auth, authorize('admin', 'hr'), createSomething);

export default router;
```

## 6. Middleware

```javascript
// authMiddleware.js
const token = header.startsWith('Bearer ') ? header.slice(7).trim() : header.trim();
const decoded = jwt.verify(token, process.env.JWT_SECRET);
req.user = decoded;
```

```javascript
// roleMiddleware.js
if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ status: 'error', message: 'Forbidden', data: null });
}
```

## 7. สูตรคะแนน

```
weighted = (score / max_score) * weight
total    = Σ weighted            // 0 - 100
final    = AVG(total)            // เฉพาะ evaluator + approved
```

- weight รวมทั้งรอบ = 100
- self assessment ไม่คิดใน final
- รูปแบบประเมิน 2 แบบ ใช้สูตรเดียวกันหมด: `scale4` (max=4), `yes_no` (max=1, score 0/1)

## 8. Status Flow

```
assignment : pending → submitted
assessment : draft → submitted → approved
                              ↘ returned → submitted
```

## 9. Endpoint ทั้งหมด (เรียงตาม workflow)

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
PUT    /api/auth/profile

GET    /api/users
GET    /api/users/:id
POST   /api/users
PUT    /api/users/:id
DELETE /api/users/:id

GET    /api/rounds
GET    /api/rounds/:id
POST   /api/rounds
PUT    /api/rounds/:id
PATCH  /api/rounds/:id/open
DELETE /api/rounds/:id

GET    /api/topics
POST   /api/topics
PUT    /api/topics/:id
DELETE /api/topics/:id

GET    /api/indicators
POST   /api/indicators
PUT    /api/indicators/:id
DELETE /api/indicators/:id

GET    /api/assignments
GET    /api/assignments/my
POST   /api/assignments
DELETE /api/assignments/:id

GET    /api/assessments/self
POST   /api/assessments/self
GET    /api/assessments/self/:id
PUT    /api/assessments/self/:id
GET    /api/assessments/assigned
GET    /api/assessments/:id
POST   /api/assessments/:id/score
PUT    /api/assessments/:id/score
POST   /api/assessments/:id/submit

POST   /api/upload
GET    /api/upload/:id

GET    /api/approvals
GET    /api/approvals/:id
POST   /api/approvals/:id/approve
POST   /api/approvals/:id/return

GET    /api/results
GET    /api/results/me
GET    /api/results/:id

GET    /api/dashboard
```

## 10. ลำดับ Import ใน app.js

```javascript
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
```

## 11. ข้อควรจำตอนเขียน

1. ใช้ `db.execute()` เท่านั้น + `?` ทุกครั้ง
2. ตรวจ `rows.length === 0` ก่อนตอบ 404
3. ตรวจสิทธิ์เจ้าของก่อนแก้ไข/ดูข้อมูล
4. อย่าส่ง `password_hash` กลับ
5. `req.user.id` มาจาก JWT
6. คะแนนต้องไม่เกิน `max_score`
7. เปิดรอบต้องมี indicator และ weight รวม = 100
8. ไฟล์รับเฉพาะ pdf/jpg/jpeg/png ไม่เกิน 5MB
9. `scale4` → `max_score = 4`, `yes_no` → `max_score = 1` (เซิร์ฟเวอร์กำหนดเอง ไม่รับจาก client)
10. `evidence_files.purpose` = `evidence` หรือ `signature` (แนบไฟล์หรือ `evidence_url` อย่างใดอย่างหนึ่ง)
11. `evaluator_assignments.committee_role` = `chair` หรือ `member`
