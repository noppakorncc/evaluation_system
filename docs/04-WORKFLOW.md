# 04 — Workflow + สูตรคะแนน

> เป้าหมาย: อธิบายทั้งระบบได้ใน 3 นาที โดยไม่ดูโค้ด

---

## 1. Flow ทั้งระบบ (ภาพเดียว)

```
[HR/Admin]                              [ผู้รับการประเมิน]        [กรรมการ]           [ประธาน]
    │                                          │                     │                  │
    ├─ 1. สร้างรอบประเมิน (rounds)              │                     │                  │
    ├─ 2. สร้างหัวข้อ (topics)                  │                     │                  │
    ├─ 3. สร้างตัวชี้วัด + น้ำหนัก (indicators) │                     │                  │
    ├─ 4. มอบหมายกรรมการ (assignments) ────────┼─────────────────────▶│                  │
    ├─ 5. เปิดรอบ (weight รวม = 100)            │                     │                  │
    │                                          │                     │                  │
    │                                          ├─ 6. ประเมินตนเอง    │                  │
    │                                          │   draft → submitted │                  │
    │                                          │                     ├─ 7. ให้คะแนน     │
    │                                          │                     │   draft → submitted
    │                                          │                     │                  │
    │                                          │                     │       8. อนุมัติ ─┤
    │                                          │                     │       approved / returned
    │                                          │                     │                  │
    └─ 9. ดูผลรวม (results) ◀──────────────────┴─────────────────────┴──────────────────┘
```

---

## 2. ลำดับการเรียก API จริง (ใช้ตอนสอบ)

```
01  POST   /api/auth/login                    → เก็บ token
02  POST   /api/rounds                        → round_id
03  POST   /api/topics                        → topic_id
04  POST   /api/indicators   (× N ตัว)        → น้ำหนักรวม = 100
05  POST   /api/assignments                   → สร้าง assessment ให้อัตโนมัติ
06  PATCH  /api/rounds/:id/open               → is_open = 1
07  POST   /api/assessments/self              → self assessment
08  PUT    /api/assessments/self/:id          → ใส่คะแนนตนเอง
09  POST   /api/assessments/:id/submit        → ส่ง self
10  POST   /api/assessments/:id/score (× N)   → กรรมการให้คะแนน
11  POST   /api/assessments/:id/submit        → ส่งของกรรมการ
12  POST   /api/approvals/:id/approve         → ประธานอนุมัติ
13  GET    /api/results                       → ดูผลรวม
```

---

## 3. Status flow (3 สถานะ)

```
assignment : pending ──submit──▶ submitted ──return──▶ pending
                                  │
assessment : draft ──submit──▶ submitted ──approve──▶ approved
              ▲                   │
              └──────return───────┘
```

| ตาราง | ค่า status |
|---|---|
| `evaluator_assignments` | `pending`, `submitted` |
| `assessments` | `draft`, `submitted`, `approved`, `returned` |

**กฎเหล็ก:**
- แก้คะแนนได้เฉพาะ `draft` / `returned`
- อนุมัติ/ส่งกลับได้เฉพาะ `submitted`
- นับผล (results) เฉพาะ `approved` + `type = 'evaluator'`

---

## 4. สูตรคะแนน (หัวใจของระบบ)

```
① คะแนนรายตัวชี้วัด
   weighted = (score / max_score) × weight

② คะแนนรวมของกรรมการ 1 คน
   total = Σ weighted        (0 – 100)

③ คะแนนสุดท้ายของผู้ถูกประเมิน
   final = AVG(total)        เฉพาะ evaluator ที่ approved
```

**ตัวอย่าง:**

| ตัวชี้วัด | score | max_score | weight | weighted |
|---|---:|---:|---:|---:|
| ความรู้ | 4 | 4 | 30 | 30.00 |
| แก้ปัญหา | 4 | 5 | 20 | 16.00 |
| ปริมาณงาน | 1 | 1 | 30 | 30.00 |
| ตรงเวลา | 3 | 4 | 20 | 15.00 |
| **รวม** | | | **100** | **91.00** |

```
final = AVG(91.00, 88.00, 85.00) = 88.00
```

**ทำไมสูตรนี้รองรับทุกแบบ:** เพราะเป็น ratio
- `yes_no` → max=1, score 0/1 → ได้ 0% หรือ 100% ของน้ำหนัก
- `scale4` → max=4, score 1–4 → ได้ 25/50/75/100%
- `score` → max อะไรก็ได้

---

## 5. ตารางสิทธิ์ (จำ 5 role)

| งาน | admin | hr | chair | evaluator | assessee |
|---|:---:|:---:|:---:|:---:|:---:|
| จัดการผู้ใช้ | ✅ | ดู | – | – | – |
| สร้าง/แก้รอบ | ✅ | ✅ | – | – | – |
| เปิด/ปิดรอบ | ✅ | ✅ | – | – | – |
| สร้างหัวข้อ/ตัวชี้วัด | ✅ | ✅ | – | – | – |
| มอบหมายกรรมการ | ✅ | ✅ | – | – | – |
| ประเมินตนเอง | – | – | – | – | ✅ |
| ให้คะแนน | – | – | – | ✅ | – |
| อนุมัติ/ส่งกลับ | ✅ | – | ✅ | – | – |
| ดูผลรวมทุกคน | ✅ | ✅ | ✅ | – | – |
| ดูผลตัวเอง | – | – | – | – | ✅ |

---

## 6. ความสัมพันธ์ข้อมูล (ER แบบข้อความ)

```
users ──┬── evaluator_assignments.assessee_id
        ├── evaluator_assignments.evaluator_id
        ├── assessments.assessee_id / evaluator_id / approver_id
        └── evidence_files.user_id

evaluation_rounds ──┬── evaluation_topics.round_id
                    ├── evaluator_assignments.round_id
                    └── assessments.round_id

evaluation_topics ── evaluation_indicators.topic_id
evaluation_indicators ── assessment_scores.indicator_id

evaluator_assignments ── assessments.assignment_id (1:1)

assessments ──┬── assessment_scores.assessment_id
              └── evidence_files.assessment_id
```

---

## 7. 3 สถานการณ์ที่ต้องอธิบายได้

### ① "เปิดรอบไม่ได้ เพราะอะไร"
> วันนี้ไม่อยู่ในช่วงวันที่ / ยังไม่มีตัวชี้วัด / น้ำหนักรวมไม่เท่ากับ 100

### ② "ทำไมผู้ประเมินเห็นงานของตัวเอง"
> เพราะ `GET /api/assessments/assigned` ใช้ `WHERE evaluator_id = req.user.id` จาก token ไม่รับ id จาก client

### ③ "ทำไมคะแนนตัวเองไม่ถูกนำไปคิด final"
> เพราะ results กรอง `type = 'evaluator'` และ `status = 'approved'` เท่านั้น — self เป็นแค่การเทียบคะแนน

---

## 8. เส้นทางข้อมูลของ 1 คะแนน

```
indicators.weight ─┐
                   ├─▶ assessment_scores.score ─▶ assessments.total_score ─▶ AVG ─▶ final_score
indicators.max_score┘        (ต่อ 1 ตัวชี้วัด)        (ต่อ 1 กรรมการ)        (ต่อ 1 คน)
```
