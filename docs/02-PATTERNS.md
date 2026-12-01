# 02 — Pattern โค้ด (จำ 1 แบบ ใช้ทั้งระบบ)

> เป้าหมาย: เขียน controller ใหม่ได้ทุกตัว โดยดูแค่ "ชื่อตาราง + ชื่อ column"

---

## 1. Response มีแค่ 2 แบบ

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

**จำ:** `status` + `message` + `data` — มี 3 key นี้เสมอ ไม่มี exception

---

## 2. `db.execute()` คืนค่าอะไร

```javascript
// SELECT → [rows, fields]
const [rows] = await db.execute('SELECT ...', [id]);
rows.length === 0   // ไม่พบข้อมูล
rows[0]             // แถวแรก

// INSERT → [result, fields]
result.insertId     // id ที่เพิ่งสร้าง

// UPDATE / DELETE → [result, fields]
result.affectedRows // 0 = ไม่พบแถวนั้น
```

**จำ:** SELECT ใช้ `rows`, ที่เหลือใช้ `result`

---

## 3. Controller template (ตัวจริงในโปรเจกต์)

```javascript
// backend/controllers/xxxController.js

import db from '../config/database.js';

// [GET /api/xxx] คำอธิบายสั้น ๆ
export async function getXxxs(req, res) {
    try {
        const [rows] = await db.execute(
            'SELECT id, title FROM xxx ORDER BY id'
        );

        return res.status(200).json({
            status: 'success',
            message: 'ดึงข้อมูลสำเร็จ',
            data: { xxx: rows }
        });
    } catch (err) {
        console.error('getXxxs Error: ', err.code || err.message);

        return res.status(500).json({
            status: 'error',
            message: 'Internal Server Error',
            data: null
        });
    }
};
```

**ทุกฟังก์ชันมี 3 ส่วนเหมือนกัน:**

```
try {
    ① ตรวจ input (ถ้าจำเป็น)
    ② await db.execute(...)
    ③ return res.json(...)
} catch (err) {
    console.error(...)
    return 500
}
```

---

## 4. 6 operation ที่ต้องเขียนได้

### ① List (ดูทั้งหมด / กรอง)

```javascript
export async function getXxxs(req, res) {
    const { round_id } = req.query;

    try {
        const [rows] = round_id
            ? await db.execute('SELECT ... FROM xxx WHERE round_id = ?', [round_id])
            : await db.execute('SELECT ... FROM xxx');

        return res.status(200).json({
            status: 'success', message: '...', data: { xxx: rows }
        });
    } catch (err) { /* 500 */ }
};
```

### ② GetOne (ดู 1 รายการ)

```javascript
const [rows] = await db.execute('SELECT ... FROM xxx WHERE id = ?', [id]);

if (rows.length === 0) {
    return res.status(404).json({
        status: 'error', message: 'ไม่พบข้อมูล', data: null
    });
}

return res.status(200).json({ status: 'success', message: '...', data: { xxx: rows[0] } });
```

### ③ Create (เพิ่ม)

```javascript
const { title } = req.body;

if (!title) {
    return res.status(400).json({ status: 'error', message: 'กรุณาป้อน title', data: null });
}

const [result] = await db.execute(
    'INSERT INTO xxx (title) VALUES (?)',
    [title]
);

return res.status(201).json({
    status: 'success',
    message: 'สร้างสำเร็จ',
    data: { xxx: { id: result.insertId, title } }
});
```

> ใช้ **201** ตอนสร้าง, **200** ตอนอ่าน/แก้/ลบ

### ④ Update (แก้)

```javascript
const [result] = await db.execute(
    'UPDATE xxx SET title = ? WHERE id = ?',
    [title, id]
);

if (result.affectedRows === 0) {
    return res.status(404).json({ status: 'error', message: 'ไม่พบข้อมูล', data: null });
}
```

### ⑤ Delete (ลบ)

```javascript
const [result] = await db.execute('DELETE FROM xxx WHERE id = ?', [id]);

if (result.affectedRows === 0) {
    return res.status(404).json({ status: 'error', message: 'ไม่พบข้อมูล', data: null });
}
```

### ⑥ ตรวจว่ามีอยู่จริงก่อนเพิ่ม (Foreign Key check)

```javascript
const [rounds] = await db.execute('SELECT id FROM evaluation_rounds WHERE id = ?', [round_id]);

if (rounds.length === 0) {
    return res.status(404).json({ status: 'error', message: 'ไม่พบรอบประเมิน', data: null });
}
```

---

## 5. Route template

```javascript
// backend/routes/xxxRoutes.js

import { Router } from 'express';
import { getXxxs, createXxx } from '../controllers/xxxController.js';
import { auth } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.get('/', auth, getXxxs);
router.post('/', auth, authorize('admin', 'hr'), createXxx);

export default router;
```

**ลำดับ middleware:** `auth` → `authorize(...)` → `handler`

---

## 6. Middleware 2 ตัว (จำสั้น ๆ)

```javascript
// authMiddleware.js — ตรวจ token แล้วใส่ req.user
const token = header.startsWith('Bearer ') ? header.slice(7).trim() : header.trim();
const decoded = jwt.verify(token, process.env.JWT_SECRET);
req.user = decoded;
next();
```

```javascript
// roleMiddleware.js — ตรวจ role
if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ status: 'error', message: 'Forbidden', data: null });
}
next();
```

---

## 7. Status code ที่ใช้จริง (มี 6 ค่า)

| Code | ใช้เมื่อ |
|---|---|
| 200 | สำเร็จ (อ่าน/แก้/ลบ) |
| 201 | สร้างสำเร็จ |
| 400 | ข้อมูลไม่ครบ / ค่าไม่ถูกต้อง |
| 401 | ไม่ได้ล็อกอิน / token ผิด |
| 403 | ล็อกอินแล้วแต่ไม่มีสิทธิ์ |
| 404 | ไม่พบข้อมูล |
| 409 | ข้อมูลซ้ำ (email ซ้ำ, มอบหมายซ้ำ) |
| 500 | error ที่ไม่ได้คาดไว้ |

---

## 8. สิ่งที่เปลี่ยนระหว่าง module มีแค่ 3 อย่าง

```
1. ชื่อตาราง        evaluation_rounds / users / ...
2. ชื่อ column      title / email / max_score / ...
3. สิทธิ์ใน route   authorize('admin', 'hr') / authorize('evaluator') / ...
```

ที่เหลือ **เหมือนกันหมด** — ถ้าจำ template ได้ 1 อัน ก็เขียนได้ทั้ง 11 module

---

## 9. กับดักที่ต้องระวัง

| กับดัก | วิธีกัน |
|---|---|
| ลืม `await` | ทุก `db.execute` ต้องมี `await` |
| ลืม `[ ]` รอบ params | `db.execute(sql, [id])` |
| ส่ง `password_hash` กลับ | SELECT ระบุ column ทุกครั้ง |
| route `/:id` อยู่ก่อน `/me` | เอา path คงที่ไว้บนสุด |
| เชื่อ id จาก client | ใช้ `req.user.id` จาก token |
| ลืมตรวจเจ้าของ | เทียบ `assessee_id === req.user.id` |
