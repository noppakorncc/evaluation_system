# 05 — แผนจำ 4 สัปดาห์ + Flashcard

> เป้าหมาย: วันที่ 30 เขียนทั้ง backend ซ้ำจากศูนย์ได้ภายใน 3 ชั่วโมง
> เวลาที่ใช้: วันละ 90 นาที (30 ทบทวน / 40 เขียนจากความจำ / 20 ทดสอบ)

---

## กฎการฝึกที่สำคัญที่สุด

```
❌ อ่านโค้ดเฉย ๆ      → จำไม่ได้
✅ ปิดโค้ดแล้วพิมพ์    → จำได้
```

ทุกวันต้องมีช่วง **"ปิดไฟล์แล้วพิมพ์"** อย่างน้อย 40 นาที
ถ้าพิมพ์ไม่ได้ → เปิดดู → ปิด → พิมพ์ใหม่ **จนกว่าจะไม่ต้องเปิด**

---

## Week 1 — SQL + โครงสร้าง (วันที่ 1–7)

| วัน | เนื้อหา | เป้าหมาย (ปิดไฟล์แล้วทำได้) |
|---|---|---|
| 1 | `docs/01-SQL.md` ข้อ 1–4 | เขียน `users` + `evaluation_rounds` ได้ |
| 2 | ข้อ 5–6 | เขียน `topics` + `indicators` + UNIQUE 4 จุดได้ |
| 3 | ข้อ 2 ทั้งตาราง | เขียนครบ 8 ตาราง (ไม่ต้องเป๊ะเรื่อง type) |
| 4 | ข้อ 6–7 | เขียน 6 คำสั่ง SQL + 3 JOIN ได้ |
| 5 | `schema.sql` ทั้งไฟล์ | พิมพ์ schema 8 ตารางจบใน 20 นาที |
| 6 | `seed.sql` | เขียน seed 6 users + 1 รอบ + 2 topics + 4 indicators |
| 7 | ทบทวน | พิมพ์ schema + seed ใหม่ทั้งชุดใน 30 นาที |

**ทริค Week 1:** เขียนใส่กระดาษก่อน 1 รอบ แล้วค่อยพิมพ์ — มือจะจำได้ดีกว่าตา

---

## Week 2 — Pattern + Module ตั้งค่า (วันที่ 8–14)

| วัน | เนื้อหา | เป้าหมาย |
|---|---|---|
| 8 | `docs/02-PATTERNS.md` ข้อ 1–3 | เขียน controller List + GetOne ได้ |
| 9 | ข้อ 4 | เขียน Create / Update / Delete ได้ |
| 10 | ข้อ 5–7 | เขียน route + middleware + status code ได้ |
| 11 | Auth module | เขียน `register` + `login` (bcrypt + jwt) ได้ |
| 12 | Users module | เขียน CRUD 5 ฟังก์ชันได้ |
| 13 | Rounds module | เขียน 6 ฟังก์ชัน + กฎเปิดรอบ 3 ข้อได้ |
| 14 | Topics + Indicators | เขียน 8 ฟังก์ชันได้ |

**เช็ค Week 2:** เปิด `backend/controllers/` ปิดให้หมด แล้วเขียน `userController.js` ใหม่ใน 15 นาที

---

## Week 3 — Module กระบวนการ (วันที่ 15–21)

| วัน | เนื้อหา | เป้าหมาย |
|---|---|---|
| 15 | `docs/03-MODULES.md` ข้อ 6 | เขียน `createAssignment` (2 INSERT) ได้ |
| 16 | `assessmentController` ครึ่งแรก | self: list/create/get/save ได้ |
| 17 | `assessmentController` ครึ่งหลัง | assigned/get/score/submit + สูตรคะแนนได้ |
| 18 | Approvals | approve + return + เงื่อนไข status ได้ |
| 19 | Results + Dashboard | `GROUP BY` + `AVG` + แยกตาม role ได้ |
| 20 | Upload | multer memory + BLOB + ตรวจสิทธิ์ไฟล์ได้ |
| 21 | ทบทวน | อธิบาย workflow ทั้งระบบด้วยปากเปล่า 3 นาที |

**เช็ค Week 3:** เขียน `submitAssessment` (สูตรคะแนน) จากความจำใน 10 นาที

---

## Week 4 — เขียนใหม่ทั้งระบบ + ซ้อมสอบ (วันที่ 22–30)

| วัน | งาน | เวลาเป้าหมาย |
|---|---|---|
| 22 | เขียน `schema.sql` + `seed.sql` ใหม่ | 40 นาที |
| 23 | เขียน `app.js` + middleware + routes ทั้ง 11 ไฟล์ | 60 นาที |
| 24 | เขียน controller: auth, users, rounds, topics, indicators | 90 นาที |
| 25 | เขียน controller: assignments, assessments | 90 นาที |
| 26 | เขียน controller: approvals, results, dashboard, upload | 70 นาที |
| 27 | รัน Docker + ทดสอบ Thunder ทั้ง 46 endpoint | 90 นาที |
| 28 | **สอบจำลอง 1**: เขียนใหม่ทั้งระบบ จับเวลา 3 ชม. | 180 นาที |
| 29 | เก็บจุดที่พลาด + ท่อง flashcard | 90 นาที |
| 30 | **สอบจำลอง 2** + เตรียมคำอธิบาย/ER/Flow | 180 นาที |

> ถ้าวันที่ 28 ทำได้ภายใน 3 ชม. → พร้อมสอบ
> ถ้าไม่ทัน → ตัดฟีเจอร์ที่ไม่จำเป็นออกก่อน (เช่น upload) แล้วเขียนส่วนหลักให้ครบ

---

## Flashcard 40 ข้อ (ถาม → ตอบ)

### SQL / Database

1. **ถาม:** ระบบมีกี่ตาราง? **ตอบ:** 8
2. **ถาม:** ตารางที่ 4 คืออะไร มี column อะไร? **ตอบ:** `evaluation_indicators` — id, topic_id, title, description, max_score, weight, scale_type, level1–4_desc, required_evidence
3. **ถาม:** FK ใช้กฎอะไร? **ตอบ:** ตารางลูกมี `_id` ของตารางแม่ + `ON DELETE CASCADE`
4. **ถาม:** UNIQUE 4 จุดอยู่ไหน? **ตอบ:** users.email, assignment(round+assessee+evaluator), assessments.assignment_id, scores(assessment+indicator)
5. **ถาม:** คะแนนใช้ชนิดอะไร? **ตอบ:** `DECIMAL(5,2)` / รวมเป็น `DECIMAL(6,2)`
6. **ถาม:** ไฟล์เก็บที่ไหน? **ตอบ:** `evidence_files.file_data` ชนิด `LONGBLOB`
7. **ถาม:** `is_open` ชนิดอะไร? **ตอบ:** `TINYINT(1)` default 0
8. **ถาม:** ลบรอบแล้วอะไรหายบ้าง? **ตอบ:** topics, indicators, assignments, assessments, scores, files (CASCADE)

### Pattern

9. **ถาม:** `db.execute` SELECT คืนอะไร? **ตอบ:** `[rows]` แล้วเช็ค `rows.length === 0`
10. **ถาม:** INSERT คืนอะไร? **ตอบ:** `result.insertId`
11. **ถาม:** UPDATE/DELETE คืนอะไร? **ตอบ:** `result.affectedRows` (0 = ไม่พบ)
12. **ถาม:** response มี 3 key อะไร? **ตอบ:** status, message, data
13. **ถาม:** สร้างข้อมูลสำเร็จใช้ status อะไร? **ตอบ:** 201
14. **ถาม:** ข้อมูลซ้ำใช้ status อะไร? **ตอบ:** 409
15. **ถาม:** middleware เรียงยังไง? **ตอบ:** auth → authorize → handler
16. **ถาม:** `req.user` มาจากไหน? **ตอบ:** จาก JWT ที่ middleware ถอดรหัสแล้ว
17. **ถาม:** ทำไม `/:id` ต้องอยู่ท้าย route? **ตอบ:** ไม่งั้น `/me`, `/self` จะถูกจับเป็น id

### Auth

18. **ถาม:** register กำหนด role อะไร? **ตอบ:** `assessee` เสมอ
19. **ถาม:** เข้ารหัสรหัสผ่านด้วยอะไร กี่รอบ? **ตอบ:** bcrypt, 10
20. **ถาม:** JWT เก็บอะไรบ้าง? **ตอบ:** id, email, role — อายุ 24 ชม.
21. **ถาม:** login ผิดตอบอะไร? **ตอบ:** 401 (ไม่บอกว่าอีเมลผิดหรือรหัสผิด)

### Workflow

22. **ถาม:** เปิดรอบต้องผ่านอะไร? **ตอบ:** วันที่, มี indicator, weight รวม = 100
23. **ถาม:** assignment สร้างอะไรเพิ่ม? **ตอบ:** assessment type=evaluator status=draft
24. **ถาม:** ห้ามมอบหมายแบบไหน? **ตอบ:** ให้ตัวเองประเมินตัวเอง / ซ้ำคนเดิมในรอบเดิม
25. **ถาม:** self assessment มีกี่ฉบับต่อรอบ? **ตอบ:** 1 ฉบับ
26. **ถาม:** แก้คะแนนได้ตอน status อะไร? **ตอบ:** draft หรือ returned
27. **ถาม:** submit ต้องมีอะไรครบ? **ตอบ:** คะแนนครบทุกตัวชี้วัดของรอบ
28. **ถาม:** อนุมัติได้ตอน status อะไร? **ตอบ:** submitted เท่านั้น
29. **ถาม:** return ต้องมีอะไร? **ตอบ:** approver_comment (เหตุผล)
30. **ถาม:** return แล้ว assignment กลับเป็นอะไร? **ตอบ:** pending

### สูตรคะแนน

31. **ถาม:** สูตร weighted? **ตอบ:** `(score / max_score) * weight`
32. **ถาม:** total คืออะไร? **ตอบ:** ผลรวม weighted ของทุกตัวชี้วัด (0–100)
33. **ถาม:** final คืออะไร? **ตอบ:** `AVG(total_score)` ของ evaluator ที่ approved
34. **ถาม:** self ถูกคิดใน final ไหม? **ตอบ:** ไม่
35. **ถาม:** yes_no ใช้ max_score เท่าไร? **ตอบ:** 1 (เซิร์ฟเวอร์กำหนดให้เอง)
36. **ถาม:** scale4 ใช้ max_score เท่าไร? **ตอบ:** 4 (เซิร์ฟเวอร์กำหนดให้เอง)

### อื่น ๆ

37. **ถาม:** ไฟล์รับอะไรบ้าง? **ตอบ:** pdf, jpg, jpeg, png ≤ 5 MB
38. **ถาม:** เก็บไฟล์ที่ไหน? **ตอบ:** memoryStorage → BLOB ใน DB
39. **ถาม:** `purpose` มีค่าอะไร? **ตอบ:** evidence, signature
40. **ถาม:** 5 role คืออะไร? **ตอบ:** admin, hr, assessee, evaluator, chair

---

## แบบทดสอบตัวเอง (ทำทุกสัปดาห์)

### ระดับ 1 — จำได้ (5 นาที)
- [ ] บอกชื่อ 8 ตารางตามลำดับ
- [ ] บอก 5 role
- [ ] บอก 3 เงื่อนไขเปิดรอบ
- [ ] บอกสูตร 3 บรรทัด

### ระดับ 2 — เขียนได้ (20 นาที)
- [ ] เขียน `CREATE TABLE users` + `evaluation_rounds`
- [ ] เขียน controller List + Create 1 ตัว
- [ ] เขียน route 1 ไฟล์
- [ ] เขียน middleware auth

### ระดับ 3 — ประกอบได้ (60 นาที)
- [ ] เขียน `app.js` ผูก route ครบ 11 กลุ่ม
- [ ] เขียน CRUD ครบของ `users`
- [ ] เขียน `submitAssessment` พร้อมสูตรคะแนน
- [ ] เขียน `getResults` ด้วย GROUP BY + AVG

### ระดับ 4 — ทั้งระบบ (180 นาที)
- [ ] schema + seed
- [ ] 11 routes + 11 controllers
- [ ] Docker up + ทดสอบ 46 endpoint
- [ ] อธิบาย workflow ให้คนอื่นฟังได้

---

## 5 จุดที่คนพลาดบ่อยที่สุด

| # | จุดพลาด | จำแบบนี้ |
|---|---|---|
| 1 | ลืม `[ ]` รอบ params | `db.execute(sql, [id])` — มี array เสมอ |
| 2 | route `/:id` มาก่อน `/me` | path คงที่ต้องอยู่บน |
| 3 | ลืมกรอง `status = 'approved'` | results ต้องกรองทั้ง type และ status |
| 4 | ลืม `type = 'self'` | assessments ปนกัน 2 ชนิด |
| 5 | คิดว่า score เก็บเป็น % | เก็บเป็นคะแนนดิบ ต้องหาร max_score ก่อน |

---

## สรุป 1 บรรทัดก่อนเข้าห้องสอบ

> **8 ตาราง → 11 module → 46 endpoint → 1 สูตร `(score/max_score)*weight` → AVG เฉพาะ approved**
