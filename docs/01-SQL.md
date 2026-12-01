# 01 — SQL ทั้งระบบ (1 หน้า)

> เป้าหมาย: เขียน `schema.sql` ทั้ง 8 ตารางได้จากความจำภายใน 15 นาที

---

## 1. กฎเดียวที่ต้องจำ

```
ตารางลูก มี _id ของตารางแม่ + FOREIGN KEY ... ON DELETE CASCADE
```

ถ้าจำกฎนี้ได้ จะได้ FK ทั้งระบบเองโดยไม่ต้องท่อง:

```
topics.round_id      → rounds
indicators.topic_id  → topics
assignments.round_id → rounds
assignments.assessee_id / evaluator_id → users
assessments.round_id / assessee_id / evaluator_id → rounds / users
assessments.assignment_id → assignments
scores.assessment_id / indicator_id → assessments / indicators
files.user_id / assessment_id → users / assessments
```

---

## 2. ตารางทั้ง 8 (เรียงตามลำดับที่ต้องสร้าง)

| # | ตาราง | Column |
|---|---|---|
| 1 | `users` | id, email, password_hash, full_name, department, role |
| 2 | `evaluation_rounds` | id, title, start_date, end_date, is_open |
| 3 | `evaluation_topics` | id, round_id, title, description |
| 4 | `evaluation_indicators` | id, topic_id, title, description, max_score, weight, scale_type, level1_desc, level2_desc, level3_desc, level4_desc, required_evidence |
| 5 | `evaluator_assignments` | id, round_id, assessee_id, evaluator_id, committee_role, status |
| 6 | `assessments` | id, round_id, assessee_id, evaluator_id, assignment_id, type, status, comment, total_score, submitted_at, approved_at, approver_id, approver_comment |
| 7 | `assessment_scores` | id, assessment_id, indicator_id, score, comment |
| 8 | `evidence_files` | id, user_id, assessment_id, purpose, file_name, mime_type, file_size, file_data, evidence_url |

**เทคนิคจำ:** แบ่งเป็น 4 กลุ่ม

```
① คน        users
② ตั้งค่า    rounds → topics → indicators
③ กระบวนการ assignments → assessments → assessment_scores
④ หลักฐาน    evidence_files
```

---

## 3. Template ที่ต้องจำ (ใช้ซ้ำทั้ง 8 ตาราง)

```sql
CREATE TABLE ชื่อตาราง (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ...column ของตาราง...
    FOREIGN KEY (column_ลูก) REFERENCES ตารางแม่(id) ON DELETE CASCADE
);
```

ตัวอย่างจริง 1 ตาราง (จำอันนี้แล้วเปลี่ยนชื่อได้เลย):

```sql
CREATE TABLE evaluation_topics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    round_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    FOREIGN KEY (round_id) REFERENCES evaluation_rounds(id) ON DELETE CASCADE
);
```

---

## 4. ชนิดข้อมูลที่ใช้จริง (มีแค่ 7 แบบ)

| ใช้กับ | ชนิด |
|---|---|
| รหัส | `INT AUTO_INCREMENT PRIMARY KEY` |
| ชื่อ / ข้อความสั้น | `VARCHAR(255)` |
| รายละเอียดยาว | `TEXT` |
| คะแนน / น้ำหนัก | `DECIMAL(5,2)` |
| คะแนนรวม | `DECIMAL(6,2)` |
| วันที่ | `DATE` |
| วันที่+เวลา | `DATETIME` |
| เปิด/ปิด | `TINYINT(1)` |
| ไฟล์ | `LONGBLOB` |

---

## 5. Constraint พิเศษ 4 จุด (ออกสอบบ่อย)

```sql
-- 1) email ห้ามซ้ำ
email VARCHAR(100) NOT NULL UNIQUE

-- 2) มอบหมายคนเดิมซ้ำในรอบเดิมไม่ได้
UNIQUE KEY unique_assignment (round_id, assessee_id, evaluator_id)

-- 3) 1 assignment มีได้ 1 แบบประเมิน
assignment_id INT NULL UNIQUE

-- 4) ให้คะแนนตัวชี้วัดเดิมซ้ำในแบบเดียวไม่ได้ (ใช้ ON DUPLICATE KEY UPDATE)
UNIQUE KEY unique_score (assessment_id, indicator_id)
```

---

## 6. 6 คำสั่ง SQL ที่ใช้ทั้งระบบ (มีแค่นี้)

```sql
-- ① ดูทั้งหมด
SELECT id, title FROM evaluation_rounds ORDER BY id DESC;

-- ② ดูตามเงื่อนไข
SELECT * FROM evaluation_indicators WHERE topic_id = ?;

-- ③ เพิ่ม
INSERT INTO evaluation_rounds (title, start_date, end_date, is_open)
VALUES (?, ?, ?, 0);

-- ④ แก้
UPDATE evaluation_rounds SET title = ?, start_date = ?, end_date = ? WHERE id = ?;

-- ⑤ ลบ
DELETE FROM evaluation_rounds WHERE id = ?;

-- ⑥ นับ / รวม / เฉลี่ย
SELECT COUNT(*) AS total, SUM(weight) AS weight_sum
FROM evaluation_indicators WHERE topic_id = ?;
```

---

## 7. 3 คำสั่ง JOIN ที่ต้องเขียนได้

```sql
-- ① JOIN 2 ตาราง (ตัวชี้วัด + ชื่อหัวข้อ)
SELECT i.id, i.title, i.weight, t.title AS topic_title
FROM evaluation_indicators i
JOIN evaluation_topics t ON i.topic_id = t.id
WHERE t.round_id = ?
ORDER BY t.id, i.id;

-- ② JOIN 3 ตาราง (assessment + ชื่อผู้รับ + ชื่อผู้ประเมิน)
SELECT a.id, a.status, a.total_score,
       r.title  AS round_title,
       u1.full_name AS assessee_name,
       u2.full_name AS evaluator_name
FROM assessments a
JOIN evaluation_rounds r ON a.round_id = r.id
JOIN users u1 ON a.assessee_id = u1.id
JOIN users u2 ON a.evaluator_id = u2.id
WHERE a.type = 'evaluator' AND a.status = 'submitted';

-- ③ GROUP BY + AVG (ผลสรุปสุดท้าย)
SELECT a.round_id, a.assessee_id,
       COUNT(*) AS evaluator_count,
       AVG(a.total_score) AS final_score
FROM assessments a
WHERE a.type = 'evaluator' AND a.status = 'approved'
GROUP BY a.round_id, a.assessee_id;
```

**กฎ GROUP BY:** ทุก column ที่อยู่ใน SELECT และไม่ถูกห่อด้วยฟังก์ชัน (COUNT/SUM/AVG) ต้องอยู่ใน `GROUP BY` ด้วย

---

## 8. กฎการลบ (CASCADE)

```
ลบรอบ  → topics → indicators → scores ถูกลบต่อกันเป็นทอด ๆ
ลบผู้ใช้ → assignments / assessments / files ของคนนั้นถูกลบ
```

ถ้าอยากลบทั้งฐานข้อมูลให้รัน `schema.sql` ใหม่ (มี `DROP TABLE` เรียงจากลูกไปแม่)

---

## 9. เช็กลิสต์ก่อนสอบ (ท่อง 6 ข้อ)

1. ชื่อตารางทั้ง 8 เรียงตามลำดับสร้าง
2. `id INT AUTO_INCREMENT PRIMARY KEY` ทุกตาราง
3. `FOREIGN KEY (...) REFERENCES ...(id) ON DELETE CASCADE`
4. UNIQUE 4 จุด (email, assignment, assignment_id, score)
5. `DECIMAL(5,2)` สำหรับคะแนน, `DECIMAL(6,2)` สำหรับคะแนนรวม
6. `TINYINT(1)` สำหรับ `is_open`
