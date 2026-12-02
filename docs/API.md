# API Documentation

Base URL: `http://localhost:3000`

Header ที่ต้องส่งเมื่อ endpoint ต้อง login:

```http
Authorization: Bearer <token>
```

Response มาตรฐาน:

```json
{ "status": "success", "message": "...", "data": {} }
```

```json
{ "status": "error", "message": "...", "data": null }
```

---

## 1. Auth

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| POST | `/api/auth/register` | public | `email, password, full_name, department` |
| POST | `/api/auth/login` | public | `email, password` |
| GET | `/api/auth/me` | login | - |
| PUT | `/api/auth/profile` | login | `full_name, department` |

**POST /api/auth/login**

```json
{ "email": "admin@test.com", "password": "123456" }
```

```json
{
  "status": "success",
  "message": "Login Successfully",
  "data": {
    "user": { "id": 1, "email": "admin@test.com", "full_name": "ผู้ดูแลระบบ", "department": "ฝ่ายไอที", "role": "admin" },
    "jwt_token": { "token": "..." }
  }
}
```

---

## 2. Users (บุคลากร)

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| GET | `/api/users` | admin, hr | - |
| GET | `/api/users/:id` | admin, hr | - |
| POST | `/api/users` | admin | `email, password, full_name, department, role` |
| PUT | `/api/users/:id` | admin | `full_name, department, role` |
| DELETE | `/api/users/:id` | admin | - |

`role` ที่อนุญาต: `admin`, `hr`, `assessee`, `evaluator`, `chair`

---

## 3. Rounds (รอบประเมิน)

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| GET | `/api/rounds` | login | - |
| GET | `/api/rounds/:id` | login | - |
| POST | `/api/rounds` | hr, admin | `title, start_date, end_date` |
| PUT | `/api/rounds/:id` | hr, admin | `title, start_date, end_date` |
| PATCH | `/api/rounds/:id/open` | hr, admin | `is_open` (0 หรือ 1) |
| DELETE | `/api/rounds/:id` | hr, admin | - |

การเปิดรอบจะตรวจว่า:

1. วันปัจจุบันอยู่ในช่วง `start_date` - `end_date`
2. มีตัวชี้วัดอย่างน้อย 1 ตัว
3. น้ำหนักตัวชี้วัดรวมกันเท่ากับ 100

---

## 4. Topics (หัวข้อประเมิน)

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| GET | `/api/topics?round_id=1` | login | - |
| POST | `/api/topics` | hr, admin | `round_id, title, description` |
| PUT | `/api/topics/:id` | hr, admin | `title, description` |
| DELETE | `/api/topics/:id` | hr, admin | - |

---

## 5. Indicators (ตัวชี้วัด)

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| GET | `/api/indicators?topic_id=1` | login | - |
| POST | `/api/indicators` | hr, admin | `topic_id, title, description, weight, scale_type, level1_desc, level2_desc, level3_desc, level4_desc, required_evidence` |
| PUT | `/api/indicators/:id` | hr, admin | เหมือน POST (ไม่ต้องส่ง topic_id) |
| DELETE | `/api/indicators/:id` | hr, admin | - |

`scale_type` กำหนดรูปแบบการประเมิน (ไม่ต้องแก้สูตรคะแนน):

| ค่า | ความหมาย | max_score ที่เซิร์ฟเวอร์กำหนด |
|---|---|---|
| `scale4` (ค่าเริ่มต้น) | สเกล 1–4 พร้อมคำอธิบาย `level1_desc` … `level4_desc` | **4** |
| `yes_no` | แบบมี / ไม่มี | **1** (ให้ score 0 หรือ 1) |

ไม่ต้องส่ง `max_score` มาใน body — เซิร์ฟเวอร์เติมจาก `scale_type` ให้เอง
เพราะสูตรเป็น `(score / max_score) * weight` จึงรองรับทั้ง 2 แบบโดยไม่ต้องเขียนโค้ดเพิ่ม

---

## 6. Assignments (มอบหมายผู้ประเมิน)

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| GET | `/api/assignments?round_id=1` | admin, hr, chair | - |
| GET | `/api/assignments/my` | evaluator | - |
| POST | `/api/assignments` | admin, hr | `round_id, assessee_id, evaluator_id, committee_role` |
| DELETE | `/api/assignments/:id` | admin, hr | - |

- `committee_role` = `chair` (ประธานกรรมการ) หรือ `member` (กรรมการ) — ไม่ส่งจะใช้ค่า `member`
- การสร้าง assignment จะสร้าง assessment (type = evaluator) ให้อัตโนมัติ

---

## 7. Self Assessment (ประเมินตนเอง)

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| GET | `/api/assessments/self?round_id=1` | login | - |
| POST | `/api/assessments/self` | login | `round_id` |
| GET | `/api/assessments/self/:id` | login (เจ้าของ) | - |
| PUT | `/api/assessments/self/:id` | login (เจ้าของ) | `scores, comment` |
| POST | `/api/assessments/:id/submit` | login (เจ้าของ) | - |

ตัวอย่าง body ของ PUT:

```json
{
  "comment": "ประเมินตนเอง",
  "scores": [
    { "indicator_id": 1, "score": 4, "comment": "ดี" },
    { "indicator_id": 2, "score": 3, "comment": "พอใช้" },
    { "indicator_id": 3, "score": 1, "comment": "มีหลักฐานครบ" }
  ]
}
```

---

## 8. Evaluator Assessment (ประเมินโดยผู้ประเมิน)

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| GET | `/api/assessments/assigned` | evaluator | - |
| GET | `/api/assessments/:id` | เจ้าของ/staff | - |
| POST | `/api/assessments/:id/score` | evaluator (เจ้าของ) | `indicator_id, score, comment` |
| PUT | `/api/assessments/:id/score` | evaluator (เจ้าของ) | `indicator_id, score, comment` |
| POST | `/api/assessments/:id/submit` | evaluator (เจ้าของ) | - |

---

## 9. Upload (ไฟล์หลักฐาน)

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| POST | `/api/upload` | login | form-data: `file`, `assessment_id`, `purpose` หรือ JSON: `evidence_url`, `assessment_id`, `purpose` |
| GET | `/api/upload/:id` | login (มีสิทธิ์) | - |

- แนบได้ 2 ทาง: อัปโหลดไฟล์ (`file`) **หรือ** ส่งลิงก์ (`evidence_url`)
- `purpose` = `evidence` (หลักฐาน, ค่าเริ่มต้น) หรือ `signature` (ลายเซ็น)
- รองรับ `pdf`, `jpg`, `jpeg`, `png` ขนาดไม่เกิน 5 MB
- `GET /api/assessments/:id` จะคืน `files` (หลักฐาน + ลายเซ็นของแบบประเมินนั้น) มาด้วย

---

## 10. Approvals (ประธานอนุมัติ)

| Method | Endpoint | สิทธิ์ | Body |
|---|---|---|---|
| GET | `/api/approvals` | chair, admin | - |
| GET | `/api/approvals/:id` | chair, admin | - |
| POST | `/api/approvals/:id/approve` | chair, admin | `approver_comment` |
| POST | `/api/approvals/:id/return` | chair, admin | `approver_comment` (บังคับ) |

---

## 11. Results (ผลการประเมิน)

| Method | Endpoint | สิทธิ์ |
|---|---|---|
| GET | `/api/results` | admin, hr, chair |
| GET | `/api/results/me` | login |
| GET | `/api/results/:id` | login (เจ้าของ/staff) |

`final_score` = ค่าเฉลี่ย `total_score` ของ assessments ที่ `type='evaluator'` และ `status='approved'`

---

## 12. Dashboard

| Method | Endpoint | สิทธิ์ |
|---|---|---|
| GET | `/api/dashboard` | login |

ผลลัพธ์แยกตาม role:

- assessee: `self_total`, `self_submitted`, `approved_results`
- evaluator: `assigned_total`, `draft_total`, `submitted_total`
- admin/hr/chair: `total_users`, `total_rounds`, `pending_assessments`, `submitted_assessments`, `approved_assessments`

---

## ลำดับการทดสอบ (Thunder Client)

1. Login `admin@test.com` → คัดลอก token
2. POST `/api/users` สร้างผู้ใช้ (ถ้าต้องการ)
3. POST `/api/rounds` สร้างรอบ
4. POST `/api/topics` สร้างหัวข้อ
5. POST `/api/indicators` สร้างตัวชี้วัด (น้ำหนักรวม = 100)
6. PATCH `/api/rounds/1/open` เปิดรอบ
7. POST `/api/assignments` มอบหมายผู้ประเมิน
8. Login `assessee1@test.com` → POST `/api/assessments/self` → PUT scores → POST submit
9. Login `evaluator@test.com` → GET `/api/assessments/assigned` → POST score → POST submit
10. Login `chair@test.com` → GET `/api/approvals` → POST approve
11. GET `/api/results`
