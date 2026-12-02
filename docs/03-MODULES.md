# 03 — Module ทั้ง 11 (ตาราง lookup)

> เป้าหมาย: เปิดดูแล้วรู้ทันทีว่า module นี้ใช้ตารางอะไร มี endpoint อะไร และมีกฎอะไร

---

## ภาพรวม

| # | Module | ไฟล์ | ตาราง | Endpoint |
|---|---|---|---|---:|
| 1 | Auth | `authController.js` | users | 4 |
| 2 | Users | `userController.js` | users | 5 |
| 3 | Rounds | `roundController.js` | evaluation_rounds | 6 |
| 4 | Topics | `topicController.js` | evaluation_topics | 4 |
| 5 | Indicators | `indicatorController.js` | evaluation_indicators | 4 |
| 6 | Assignments | `assignmentController.js` | evaluator_assignments | 4 |
| 7 | Assessments | `assessmentController.js` | assessments, assessment_scores | 9 |
| 8 | Upload | `uploadController.js` | evidence_files | 2 |
| 9 | Approvals | `approvalController.js` | assessments | 4 |
| 10 | Results | `resultController.js` | assessments, scores | 3 |
| 11 | Dashboard | `dashboardController.js` | ทุกตาราง | 1 |
| | | | **รวม** | **46** |

---

## 1. Auth — `authController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| POST | `/api/auth/register` | ไม่ต้องล็อกอิน | role = `assessee` เสมอ, email ห้ามซ้ำ |
| POST | `/api/auth/login` | ไม่ต้องล็อกอิน | bcrypt.compare → JWT อายุ 24 ชม. |
| GET | `/api/auth/me` | login | ใช้ `req.user.id` |
| PUT | `/api/auth/profile` | login | แก้ได้แค่ full_name, department |

**SQL หัวใจ:** `SELECT id, password_hash FROM users WHERE email = ?`

---

## 2. Users — `userController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| GET | `/api/users` | admin, hr | ไม่ส่ง password_hash |
| GET | `/api/users/:id` | admin, hr | 404 ถ้าไม่พบ |
| POST | `/api/users` | admin | role ต้องอยู่ใน 5 ค่า |
| PUT | `/api/users/:id` | admin | แก้ full_name / department / role |
| DELETE | `/api/users/:id` | admin | ข้อมูลลูกถูกลบตาม CASCADE |

**5 role:** `admin`, `hr`, `assessee`, `evaluator`, `chair`

---

## 3. Rounds — `roundController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| GET | `/api/rounds` | login | เรียงใหม่สุดก่อน |
| GET | `/api/rounds/:id` | login | |
| POST | `/api/rounds` | hr, admin | `start_date <= end_date` |
| PUT | `/api/rounds/:id` | hr, admin | ไม่แตะ is_open |
| PATCH | `/api/rounds/:id/open` | hr, admin | **ดูกฎเปิดรอบด้านล่าง** |
| DELETE | `/api/rounds/:id` | hr, admin | CASCADE ทั้งรอบ |

**กฎเปิดรอบ (3 ข้อ — ออกสอบแน่):**

```
1. วันนี้ต้องอยู่ระหว่าง start_date ถึง end_date
2. ต้องมีตัวชี้วัดอย่างน้อย 1 ตัว
3. SUM(weight) ของทั้งรอบ = 100
```

```sql
SELECT COUNT(*) AS total, COALESCE(SUM(i.weight), 0) AS weight_sum
FROM evaluation_indicators i
JOIN evaluation_topics t ON i.topic_id = t.id
WHERE t.round_id = ?
```

---

## 4. Topics — `topicController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| GET | `/api/topics?round_id=` | login | กรองตามรอบได้ |
| POST | `/api/topics` | hr, admin | ต้องมี round_id ที่มีจริง |
| PUT | `/api/topics/:id` | hr, admin | |
| DELETE | `/api/topics/:id` | hr, admin | indicators ถูกลบตาม |

---

## 5. Indicators — `indicatorController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| GET | `/api/indicators?topic_id=` | login | |
| POST | `/api/indicators` | hr, admin | weight 0–100, scale_type = scale4 / yes_no (max_score เซิร์ฟเวอร์กำหนด) |
| PUT | `/api/indicators/:id` | hr, admin | |
| DELETE | `/api/indicators/:id` | hr, admin | scores ถูกลบตาม |

**2 รูปแบบการประเมิน (สำคัญ):**

| scale_type | max_score (เซิร์ฟเวอร์กำหนด) | ความหมาย |
|---|---|---|
| `scale4` (default) | **4** | สเกล 1–4 + level1_desc…level4_desc |
| `yes_no` | **1** | มี/ไม่มี (ให้ 0 หรือ 1) |

```javascript
const type = scale_type || 'scale4';
const SCALE = { scale4: 4, yes_no: 1 };

if (!(type in SCALE)) {
    return res.status(400).json({ ... });
}

const max_score = SCALE[type];   // ไม่รับจาก body
```

---

## 6. Assignments — `assignmentController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| GET | `/api/assignments?round_id=` | admin, hr, chair | JOIN ชื่อคนมาให้ |
| GET | `/api/assignments/my` | evaluator | WHERE evaluator_id = ฉัน |
| POST | `/api/assignments` | admin, hr | **ห้ามประเมินตัวเอง, ห้ามซ้ำ** |
| DELETE | `/api/assignments/:id` | admin, hr | assessment ถูกลบตาม |

**สิ่งที่ POST ทำ 2 อย่าง:**

```javascript
// 1) INSERT assignment
// 2) INSERT assessments (type='evaluator', status='draft') ผูก assignment_id ทันที
```

`committee_role` = `chair` (ประธาน) หรือ `member` (กรรมการ)

---

## 7. Assessments — `assessmentController.js` (ใหญ่สุด)

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| GET | `/api/assessments/self` | login | type = self ของฉัน |
| POST | `/api/assessments/self` | login | รอบต้องเปิด, 1 ฉบับ/รอบ |
| GET | `/api/assessments/self/:id` | เจ้าของ | |
| PUT | `/api/assessments/self/:id` | เจ้าของ | แก้ได้เฉพาะ draft/returned |
| GET | `/api/assessments/assigned` | evaluator | งานที่ต้องประเมิน |
| GET | `/api/assessments/:id` | เจ้าของ/staff | คืน indicators + scores + files |
| POST | `/api/assessments/:id/score` | evaluator | score ≤ max_score |
| PUT | `/api/assessments/:id/score` | evaluator | เหมือน POST |
| POST | `/api/assessments/:id/submit` | เจ้าของ | ต้องครบทุกตัวชี้วัด |

**self vs evaluator:** ใช้ตาราง `assessments` เดียวกัน แยกด้วย `type` (`self` / `evaluator`)

**ตอน submit:**

```
1. COUNT(scores) ต้อง >= COUNT(indicators ของรอบ)
2. total = Σ (score / max_score) * weight
3. UPDATE assessments SET status='submitted', total_score=?, submitted_at=NOW()
4. ถ้า type=evaluator → UPDATE assignments SET status='submitted'
```

---

## 8. Upload — `uploadController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| POST | `/api/upload` | login | ไฟล์ หรือ evidence_url อย่างใดอย่างหนึ่ง |
| GET | `/api/upload/:id` | เจ้าของ/staff | ถ้าเป็นลิงก์คืน JSON |

**ข้อจำกัด:** pdf / jpg / jpeg / png, ≤ 5 MB, เก็บใน DB เป็น BLOB

`purpose` = `evidence` (หลักฐาน) หรือ `signature` (ลายเซ็น)

---

## 9. Approvals — `approvalController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| GET | `/api/approvals` | chair, admin | เฉพาะ status = submitted |
| GET | `/api/approvals/:id` | chair, admin | + คะแนนรายตัวชี้วัด |
| POST | `/api/approvals/:id/approve` | chair, admin | submitted → approved |
| POST | `/api/approvals/:id/return` | chair, admin | submitted → returned + ต้องมีเหตุผล |

**อนุมัติ/ส่งกลับได้เฉพาะ `submitted`** (อนุมัติซ้ำ → 400)

---

## 10. Results — `resultController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| GET | `/api/results` | admin, hr, chair | ทุกคน ทุกรอบ |
| GET | `/api/results/me` | login | ของฉันคนเดียว |
| GET | `/api/results/:id` | ตาม role | ตรวจเจ้าของก่อน |

**เอาเฉพาะ evaluator ที่ approved แล้ว** และ `final_score = AVG(total_score)`

```sql
SELECT a.round_id, a.assessee_id,
       COUNT(*) AS evaluator_count,
       AVG(a.total_score) AS final_score
FROM assessments a
WHERE a.type = 'evaluator' AND a.status = 'approved'
GROUP BY a.round_id, a.assessee_id
```

---

## 11. Dashboard — `dashboardController.js`

| Method | Path | สิทธิ์ | กฎ |
|---|---|---|---|
| GET | `/api/dashboard` | login | แยกข้อมูลตาม role |

| Role | ได้อะไร |
|---|---|
| assessee | self_total, self_submitted, approved_results |
| evaluator | assigned_total, draft_total, submitted_total |
| admin/hr/chair | total_users, total_rounds, pending/submitted/approved |

**SQL:** `SELECT COUNT(*) AS total FROM ... WHERE ...` ซ้ำ ๆ กันคนละเงื่อนไข
