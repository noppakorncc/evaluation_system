# ระบบประเมินบุคลากร (Personnel Evaluation System)

Backend ด้วย Node.js + Express + MySQL (โครงสร้างเรียบง่าย ตาม Base Source Code)

## โครงสร้างโปรเจกต์

```
evaluation_system/
├── backend/
│   ├── config/database.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── roundController.js
│   │   ├── topicController.js
│   │   ├── indicatorController.js
│   │   ├── assignmentController.js
│   │   ├── assessmentController.js
│   │   ├── approvalController.js
│   │   ├── resultController.js
│   │   ├── dashboardController.js
│   │   └── uploadController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── roleMiddleware.js
│   ├── routes/
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── Dockerfile
├── database/
│   ├── schema.sql
│   └── seed.sql
├── docs/
│   ├── 01-SQL.md          ← Study Pack: SQL + 8 ตาราง
│   ├── 02-PATTERNS.md     ← Study Pack: pattern โค้ด
│   ├── 03-MODULES.md      ← Study Pack: 11 module / 46 endpoint
│   ├── 04-WORKFLOW.md     ← Study Pack: flow + สูตรคะแนน
│   ├── 05-STUDY-PLAN.md   ← Study Pack: แผน 4 สัปดาห์ + flashcard
│   ├── API.md             ← เอกสาร API ครบทุก endpoint
│   ├── CHEATSHEET.md      ← สรุปสั้นสำหรับท่อง
│   └── Thunder-Collection.json
└── docker-compose.yml
```

## วิธีรันด้วย Docker (แนะนำ)

```bash
docker compose up --build
```

- API: http://localhost:3000
- phpMyAdmin: http://localhost:8081 (user: root / pass: rootpass)
- MySQL host port: 3307

ฐานข้อมูลและ seed จะถูก import อัตโนมัติเมื่อสร้าง volume ครั้งแรก
ถ้าต้องการ import ใหม่: `docker compose down -v` แล้ว `docker compose up --build`

## วิธีรันแบบ Local

1. สร้างฐานข้อมูล
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

2. ติดตั้งและรัน
```bash
cd backend
npm install
copy .env.example .env
npm start
```

## บัญชีทดสอบ (รหัสผ่านทุกบัญชี: 123456)

| Role | Email |
|---|---|
| admin | admin@test.com |
| hr | hr@test.com |
| chair | chair@test.com |
| evaluator | evaluator@test.com |
| assessee | assessee1@test.com |
| assessee | assessee2@test.com |

## สูตรคำนวณคะแนน

```
weighted = (score / max_score) * weight
total    = ผลรวม weighted ของทุกตัวชี้วัด (0-100)
final    = ค่าเฉลี่ย total ของ assessments ที่ type='evaluator' และ status='approved'
```

- น้ำหนัก (weight) ของทุกตัวชี้วัดในรอบต้องรวมกัน = 100
- คะแนน self assessment ไม่ถูกนำไปคิดในผลสุดท้าย

## Workflow การทดสอบด้วย Thunder Client

1. Login เป็น `admin@test.com` → คัดลอก token
2. สร้างรอบประเมิน (POST /api/rounds)
3. สร้างหัวข้อ (POST /api/topics)
4. สร้างตัวชี้วัด (POST /api/indicators)
5. เปิดรอบ (PATCH /api/rounds/:id/open)
6. Login เป็น `assessee1@test.com` → สร้างและส่งแบบประเมินตนเอง
7. Login เป็น `evaluator@test.com` → ดูงานที่ได้รับมอบหมาย, ให้คะแนน, ส่งผล
8. Login เป็น `chair@test.com` → อนุมัติผล
9. ดูผลลัพธ์ (GET /api/results)
