# Frontend — ระบบประเมินบุคลากร

Frontend ของระบบประเมินบุคลากร สร้างด้วย **Vue 3 + Vite** โดยใช้ JavaScript ล้วน (Composition API + `<script setup>`) เชื่อมต่อ API จริงของ backend ที่มีอยู่ในโปรเจกต์นี้ ไม่มี mock API และไม่มีการแก้ไข backend

## เทคโนโลยีที่ใช้

- Vue 3.5 (Composition API, `<script setup>`)
- Vite 8
- Vue Router 5
- Axios
- Tailwind CSS 4 (`@tailwindcss/vite`)
- localStorage สำหรับเก็บ token, role และข้อมูลผู้ใช้
- ไอคอนเป็น inline SVG ภายในโปรเจกต์ ไม่มี dependency UI ภายนอก

## สิ่งที่ต้องเตรียม

- Node.js **20.19+** หรือ **22.12+**
- npm
- Backend + MySQL ของโปรเจกต์รันอยู่ที่ `http://localhost:3000`
- ฐานข้อมูลถูก seed แล้ว (ดูบัญชีทดสอบด้านล่าง)

## วิธีติดตั้งและรัน

```bash
cd frontend
npm install
```

สร้างไฟล์ `.env` จากตัวอย่าง:

```bash
copy .env.example .env
```

ค่าเริ่มต้นใน `.env`:

```env
VITE_API_URL=http://localhost:3000/api
```

> ถ้า backend อยู่คนละเครื่อง/คนละพอร์ต ให้แก้ค่านี้เป็น URL ของ API นั้น

รันโหมดพัฒนา:

```bash
npm run dev
```

เปิด `http://localhost:5173`

> ใน PowerShell หากคำสั่ง `npm` ถูกบล็อก ให้ใช้ `npm.cmd` เช่น `npm.cmd run dev`

### Build สำหรับใช้งานจริง

```bash
npm run build
npm run preview
```

- ไฟล์ production อยู่ที่ `dist/`
- `npm run preview` เปิดที่ `http://localhost:4173`
- ต้องตั้งค่า web server ให้ fallback ไปที่ `index.html` สำหรับ SPA route เช่น `/dashboard`, `/assessments/self` ฯลฯ

## บัญชีทดสอบ

รหัสผ่านทุกบัญชีคือ `123456`

| Role | Email | ชื่อในระบบ | ใช้ทดสอบอะไร |
|---|---|---|---|
| admin | `admin@test.com` | ผู้ดูแลระบบ | จัดการบุคลากรและข้อมูลตั้งต้นทั้งหมด |
| hr | `hr@test.com` | เจ้าหน้าที่ HR | จัดการรอบ/หัวข้อ/ตัวชี้วัด/การมอบหมาย และดูรายงาน |
| assessee | `assessee1@test.com` | บุคลากร หนึ่ง | ประเมินตนเองและดูผลของตนเอง |
| assessee | `assessee2@test.com` | บุคลากร สอง | ประเมินตนเอง (ใช้ทดสอบหลายคน) |
| evaluator | `evaluator@test.com` | ผู้ประเมิน ทดสอบ | ให้คะแนนผู้รับการประเมินที่ได้รับมอบหมาย |
| chair | `chair@test.com` | ประธานกรรมการ | อนุมัติ/ส่งกลับผลการประเมิน |

Seed สร้างรอบประเมินที่เปิดใช้งาน 2 หัวข้อ 4 ตัวชี้วัด (น้ำหนักรวม 100) และมอบหมายผู้ประเมินให้ assessee ทั้ง 2 คนแล้ว แต่ **ยังไม่สร้างแบบประเมินตนเอง** ผู้รับการประเมินต้องกดเริ่มประเมินเองในหน้า “ประเมินตนเอง”

## โครงสร้างโปรเจกต์

```text
frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── api.js                  # Axios instance + JWT + จัดการ 401
│   ├── utils.js                # label, format วันที่/คะแนน, auth storage, error message
│   ├── style.css               # Tailwind + design tokens + component classes
│   ├── App.vue
│   ├── main.js
│   ├── components/
│   │   ├── AppLayout.vue       # layout หลัก + sidebar + navbar
│   │   ├── ConfirmModal.vue
│   │   ├── EvidenceList.vue
│   │   ├── EvidenceUpload.vue
│   │   ├── Icon.vue
│   │   ├── Loading.vue
│   │   ├── Modal.vue
│   │   ├── Navbar.vue
│   │   ├── Sidebar.vue
│   │   └── StatusBadge.vue
│   ├── router/
│   │   └── index.js            # route + auth guard + role guard
│   └── views/
│       ├── Dashboard.vue       # dashboard ตาม role
│       ├── auth/
│       │   ├── Login.vue
│       │   └── Register.vue
│       ├── shared/
│       │   ├── Personnel.vue
│       │   ├── Rounds.vue
│       │   ├── Topics.vue
│       │   ├── Indicators.vue
│       │   ├── Assignments.vue
│       │   └── Results.vue
│       ├── assessee/
│       │   ├── SelfAssessments.vue
│       │   ├── SelfAssessmentForm.vue
│       │   └── MyResults.vue
│       ├── evaluator/
│       │   ├── Assigned.vue
│       │   └── Evaluate.vue
│       └── chair/
│           ├── Approvals.vue
│           └── Review.vue
├── .env.example
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## เส้นทางและสิทธิ์การเข้าถึง

| Path | Role ที่เข้าได้ | หน้าที่ |
|---|---|---|
| `/login` | public | เข้าสู่ระบบ |
| `/register` | public | สมัครสมาชิก (ได้ role assessee) |
| `/dashboard` | ทุก role | ภาพรวมตาม role |
| `/personnel` | admin, hr | ดูบุคลากร; เพิ่ม/แก้ไข/ลบ เฉพาะ admin |
| `/rounds` | admin, hr | จัดการรอบประเมิน เปิด/ปิดรอบ |
| `/topics` | admin, hr | จัดการหัวข้อประเมิน |
| `/indicators` | admin, hr | จัดการตัวชี้วัด น้ำหนัก และ rubrics |
| `/assignments` | admin, hr | มอบหมายผู้ประเมิน |
| `/results` | admin, hr, chair | รายงานผลที่อนุมัติแล้ว + ส่งออก CSV |
| `/self-assessments` | assessee | รายการแบบประเมินตนเอง + เริ่มรอบใหม่ |
| `/self-assessments/:id` | assessee | ทำ/แก้ไข/ส่งแบบประเมินตนเอง |
| `/my-results` | assessee | ผลการประเมินของตนเอง |
| `/assigned` | evaluator | งานที่ได้รับมอบหมาย |
| `/evaluate/:id` | evaluator | ให้คะแนนและส่งผล |
| `/approvals` | chair | รายการรออนุมัติ |
| `/approvals/:id` | chair | ตรวจสอบ/อนุมัติ/ส่งกลับ |

Route guard ตรวจ `token` และ `role` จาก localStorage ก่อนเข้าหน้า และ backend ตรวจสิทธิ์จริงทุก request อีกชั้นหนึ่ง

## การเชื่อมต่อ API

Base URL: `VITE_API_URL` (ค่าเริ่มต้น `http://localhost:3000/api`)

ทุก request แนบ header:

```http
Authorization: Bearer <jwt_token>
```

ถ้า API ตอบ `401` (ยกเว้น login) ระบบจะล้าง token/role/user และพาไป `/login?expired=1`

### Endpoint ที่ frontend ใช้งาน

| หมวด | Method + Endpoint | ใช้ในหน้า |
|---|---|---|
| Auth | `POST /auth/register` | Register |
| Auth | `POST /auth/login` | Login |
| Dashboard | `GET /dashboard` | Dashboard |
| Users | `GET /users` | Personnel, Assignments |
| Users | `POST /users` | Personnel (admin) |
| Users | `PUT /users/:id` | Personnel (admin) |
| Users | `DELETE /users/:id` | Personnel (admin) |
| Rounds | `GET /rounds` | หลายหน้า |
| Rounds | `POST /rounds` | Rounds |
| Rounds | `PUT /rounds/:id` | Rounds |
| Rounds | `PATCH /rounds/:id/open` | Rounds |
| Rounds | `DELETE /rounds/:id` | Rounds |
| Topics | `GET /topics` | Topics, Indicators |
| Topics | `POST /topics` | Topics |
| Topics | `PUT /topics/:id` | Topics |
| Topics | `DELETE /topics/:id` | Topics |
| Indicators | `GET /indicators` | Indicators |
| Indicators | `POST /indicators` | Indicators |
| Indicators | `PUT /indicators/:id` | Indicators |
| Indicators | `DELETE /indicators/:id` | Indicators |
| Assignments | `GET /assignments` | Assignments |
| Assignments | `POST /assignments` | Assignments |
| Assignments | `DELETE /assignments/:id` | Assignments |
| Self assessment | `GET /assessments/self` | SelfAssessments |
| Self assessment | `POST /assessments/self` | SelfAssessments |
| Self assessment | `GET /assessments/self/:id` | SelfAssessmentForm |
| Self assessment | `PUT /assessments/self/:id` | SelfAssessmentForm |
| Assessment | `POST /assessments/:id/submit` | SelfAssessmentForm, Evaluate |
| Evaluator | `GET /assessments/assigned` | Assigned, Evaluate |
| Evaluator | `GET /assessments/:id` | Evaluate, Review |
| Evaluator | `POST /assessments/:id/score` | Evaluate |
| Upload | `POST /upload` | EvidenceUpload |
| Upload | `GET /upload/:id` | EvidenceList |
| Approvals | `GET /approvals` | Approvals |
| Approvals | `GET /approvals/:id` | Review |
| Approvals | `POST /approvals/:id/approve` | Review |
| Approvals | `POST /approvals/:id/return` | Review |
| Results | `GET /results` | Results |
| Results | `GET /results/me` | MyResults |

รายละเอียด endpoint/สิทธิ์ของ backend ดูเพิ่มเติมที่ [`../docs/API.md`](../docs/API.md)

### รูปแบบข้อมูลที่สำคัญ

- ผลตอบกลับสำเร็จ: `{ status: 'success', message, data }`
- ผลตอบกลับผิดพลาด: `{ status: 'error', message, data: null }`
- Login: token อยู่ที่ `response.data.data.jwt_token.token`
- ผู้ใช้: `response.data.data.user`
- คะแนนเต็ม/น้ำหนัก/คะแนนที่ได้ เป็นตัวเลข ควรแปลงด้วย `Number()` ก่อนคำนวณ
- `scale_type`: `score` (กรอกอิสระ), `scale4` (เต็ม 4), `yes_no` (เต็ม 1)
- การบันทึกคะแนนตนเองใช้ bulk PUT (`scores[]` + `comment`)
- การบันทึกคะแนนของผู้ประเมินใช้ POST ทีละตัวชี้วัด แล้วจึง submit
- การ submit จะคำนวณ `(score / max_score) * weight` ให้เอง
- การอนุมัติ/ส่งกลับใช้ `approver_comment` และการส่งกลับบังคับต้องมีเหตุผล

## ฟีเจอร์ที่ทำเสร็จ

- เข้าสู่ระบบ/สมัครสมาชิก พร้อม validation และข้อความภาษาไทย
- เก็บ JWT ใน localStorage, แนบ header อัตโนมัติ, จัดการ 401 และ session หมดอายุ
- Route guard ตาม role และเมนู sidebar ที่เปลี่ยนตาม role
- Dashboard แยกข้อมูลตาม role (admin/hr/chair, assessee, evaluator)
- จัดการบุคลากร: ค้นหา, กรอง role, เพิ่ม/แก้ไข/ลบ (admin)
- จัดการรอบประเมิน: สร้าง/แก้ไข/ลบ, เปิด/ปิดรอบ, แสดงช่วงวันที่และสถานะ
- จัดการหัวข้อประเมินตามรอบ
- จัดการตัวชี้วัด: คะแนนเต็ม, น้ำหนัก, 3 รูปแบบการให้คะแนน, คำอธิบายระดับ 1–4, หลักฐานที่ต้องแนบ
- แสดงน้ำหนักรวมและเตือนเมื่อน้ำหนักรวมไม่เท่ากับ 100
- มอบหมายผู้ประเมิน: เลือกได้ทั้งผู้รับการประเมิน ผู้ประเมิน และบทบาทกรรมการ
- ประเมินตนเอง: เริ่มตามรอบที่เปิด, บันทึกฉบับร่าง, แก้ไข, ส่ง, ดูแบบอ่านอย่างเดียวหลังส่ง
- แนบหลักฐานได้ทั้งไฟล์ (PDF/JPG/JPEG/PNG ≤ 5 MB) และลิงก์
- ดาวน์โหลดหลักฐานผ่าน Axios แบบ blob พร้อม JWT
- ผู้ประเมิน: ดูงานที่ได้รับมอบหมาย, ให้คะแนนทีละตัวชี้วัด, บันทึกคะแนน, ส่งผล
- รองรับกรณีถูกส่งกลับ: แก้ไขคะแนนและส่งใหม่ได้
- ประธานกรรมการ: ดูรายการรออนุมัติ, ตรวจคะแนน/หลักฐาน, อนุมัติ, ส่งกลับพร้อมเหตุผล (บังคับ)
- รายงานผลเฉพาะที่อนุมัติแล้ว, กรองตามรอบ/หน่วยงาน/คำค้น, ส่งออก CSV
- ผู้รับการประเมินดูผลของตนเอง
- UI ภาษาไทย โทนน้ำเงิน/เทาอ่อน/ขาว ตาราง การ์ด badge modal confirm dialog
- Loading / empty / error / success states และ responsive layout

## แนวทางทดสอบตาม Role

> หากต้องการผลลัพธ์ที่สะอาด แนะนำให้เริ่มจากฐานข้อมูล seed ใหม่ด้วย `docker compose down -v` แล้ว `docker compose up -d --build` (คำเตือน: ลบข้อมูลเดิมทั้งหมด)
>
> หากฐานข้อมูลมีการทดสอบอยู่แล้ว สามารถใช้ข้อมูลที่มีอยู่หรือสร้างรอบใหม่แทนได้

### 1) Admin

1. เข้าสู่ระบบด้วย `admin@test.com` / `123456`
2. ตรวจ Dashboard: จำนวนบุคลากร รอบประเมิน และสถานะแบบประเมิน
3. ไปที่ **บุคลากร** ทดสอบค้นหา/กรอง role และปุ่มเพิ่ม/แก้ไข/ลบ (เห็นเฉพาะ admin)
4. ไปที่ **รอบประเมิน** ตรวจสถานะรอบและปุ่มเปิด/ปิด
5. ไปที่ **หัวข้อประเมิน → ตัวชี้วัด** ตรวจน้ำหนักรวม 100 และแก้ไขตัวชี้วัดได้
6. ไปที่ **การมอบหมาย** ตรวจรายการที่ seed ไว้ และทดลองเพิ่ม/ลบ (ระวัง: การลบจะลบแบบประเมินและคะแนนที่ผูกอยู่)
7. ไปที่ **รายงานผล** ตรวจว่ายังไม่มีผลถ้ายังไม่มีใครอนุมัติ

### 2) HR

1. ออกจากระบบ แล้วเข้า `hr@test.com` / `123456`
2. ตรวจว่าเมนูบุคลากร/รอบ/หัวข้อ/ตัวชี้วัด/การมอบหมาย/รายงานผลแสดงครบ
3. เปิด **บุคลากร** ต้องไม่เห็นปุ่มเพิ่ม/แก้ไข/ลบ (HR ดูได้อย่างเดียว)
4. เปิด **รอบประเมิน** และทดลองสร้าง/แก้ไขรอบ (HR มีสิทธิ์)
5. ตรวจว่ารายงานผลแสดงเฉพาะผลที่อนุมัติแล้ว

### 3) Assessee — ประเมินตนเอง

1. เข้า `assessee1@test.com` / `123456`
2. ไปที่ **ประเมินตนเอง** → เห็นรอบที่เปิดใช้งาน 1 รอบ → กด **เริ่มประเมิน**
3. ให้คะแนนครบทั้ง 4 ตัวชี้วัด (แต่ละแบบมี UI ต่างกัน: scale4 / กรอกตัวเลข / มี-ไม่มี)
4. กด **บันทึกฉบับร่าง** → ตรวจข้อความสำเร็จ
5. แนบหลักฐาน: อัปโหลดไฟล์ PDF/JPG/PNG ขนาด ≤ 5 MB หรือแนบลิงก์ `https://...`
6. กด **ส่งแบบประเมิน** → ยืนยัน → สถานะเปลี่ยนเป็น **ส่งแล้ว** และฟอร์มเป็นอ่านอย่างเดียว
7. ไปที่ **ผลของฉัน** → ยังไม่มีผลจนกว่าผู้ประเมินจะส่งและประธานอนุมัติ

### 4) Evaluator — ให้คะแนน

1. เข้า `evaluator@test.com` / `123456`
2. ไปที่ **งานที่ต้องประเมิน** → เห็น 2 รายการ (บุคลากร หนึ่ง, บุคลากร สอง)
3. เปิดรายการของ **บุคลากร หนึ่ง** → ให้คะแนนครบ 4 ตัวชี้วัด
4. กด **บันทึกคะแนน** → ตรวจข้อความสำเร็จและคะแนนรวม
5. กด **ส่งผลการประเมิน** → ยืนยัน → สถานะเป็น **ส่งแล้ว**
6. ทดลองส่งโดยให้คะแนนไม่ครบ → ระบบต้องแจ้งเตือนและไม่ให้ส่ง

### 5) Chair — อนุมัติ / ส่งกลับ

1. เข้า `chair@test.com` / `123456`
2. ไปที่ **รายการรออนุมัติ** → เห็นรายการที่ผู้ประเมินส่งแล้ว
3. กด **ตรวจสอบ** → ตรวจคะแนนรายตัวชี้วัด
4. กด **อนุมัติผลการประเมิน** → ใส่ความเห็น (ถ้ามี) → ยืนยัน → สถานะเป็น **อนุมัติแล้ว**
5. ทดสอบส่งกลับ: เปิดอีกรายการ → กด **ส่งกลับแก้ไข** → กดยืนยันโดยไม่ใส่เหตุผล ต้องขึ้น error → ใส่เหตุผลแล้วยืนยัน
6. ไปที่ **รายงานผล** → เห็นเฉพาะรายการที่อนุมัติแล้ว

### 6) ทดสอบวงจรส่งกลับ

1. เข้า `evaluator@test.com` อีกครั้ง → รายการที่ถูกส่งกลับจะแสดงสถานะ **ส่งกลับแก้ไข**
2. เปิดรายการ → แก้ไขคะแนน → ส่งผลอีกครั้ง
3. เข้า `chair@test.com` → อนุมัติรายการที่ส่งใหม่
4. เข้า `assessee1@test.com` → **ผลของฉัน** ต้องแสดงคะแนนที่อนุมัติแล้ว

### 7) ทดสอบ Route Guard

- ขณะ login เป็น assessee พิมพ์ `/personnel` → ต้องถูกพากลับ `/dashboard`
- ขณะ login เป็น HR พิมพ์ `/self-assessments` → ต้องถูกพากลับ `/dashboard`
- ออกจากระบบ แล้วเปิด `/results` → ต้องไป `/login`
- token หมดอายุ/ถูกแก้ → API ตอบ 401 → ระบบล้างข้อมูลและไป `/login?expired=1`

## ข้อจำกัดและช่องว่างที่ทราบ (Known Gaps)

ข้อจำกัดเหล่านี้เป็นข้อจำกัดของ backend/ข้อมูลที่มีอยู่ จึงไม่สร้าง API ปลอมหรือแก้ backend:

1. **ไม่มี assessment ID ใน `/results`** ทำให้รายงานผลไม่สามารถลิงก์ไปหน้ารายละเอียด `/results/:id` ได้ และไม่มี API แจกแจงคะแนนรายผู้ประเมินในหน้ารายงาน
2. **ไม่มี API รายงานตามหน่วยงาน/ความคืบหน้าแยกแผนก** หน้ารายงานจึงกรอง/สรุปจากข้อมูล `/results` เท่านั้น
3. **ไม่มีการแก้ไข assignment** ต้องลบแล้วสร้างใหม่ และการลบ assignment จะ cascade ไปยัง assessment/คะแนนที่ผูกอยู่
4. **ผู้ประเมินไม่เห็นเหตุผลที่ถูกส่งกลับ** เพราะ `/assessments/:id` ไม่คืน `approver_comment` และผู้ประเมินไม่มีสิทธิ์เรียก `/approvals/:id` หน้า Evaluate แสดงได้เพียงข้อความแจ้งว่าถูกส่งกลับ
5. **หลักฐานของ self-assessment ไม่ถูกแชร์ให้ผู้ประเมิน/ประธาน** เนื่องจากไฟล์ผูกกับ assessment ID ของตนเอง และ API ไม่ได้เชื่อม self assessment กับ evaluator assessment ผู้ประเมินต้องแนบหลักฐานในแบบของตนเองแยก
6. **ลบ/แทนที่หลักฐานไม่ได้** เพราะไม่มี endpoint สำหรับลบไฟล์
7. **ประธานกรรมการให้คะแนนไม่ได้** เพราะ route ให้คะแนนถูกจำกัดเฉพาะ evaluator (ประธานทำได้เพียงอนุมัติ/ส่งกลับ)
8. **HR สร้าง/แก้ไข/ลบผู้ใช้ไม่ได้** (backend อนุญาตเฉพาะ admin) หน้า Personnel จึงซ่อนปุ่มเหล่านั้นสำหรับ HR
9. **ไม่มี pagination/search ฝั่ง server** ทุกรายการโหลดมาทั้งหมดแล้วกรองในเบราว์เซอร์ เหมาะกับข้อมูลขนาดเล็ก
10. **ไม่มีหน้าแก้ไขโปรไฟล์/เปลี่ยนรหัสผ่าน** แม้ backend จะมี `PUT /auth/profile` และ `GET /auth/me`
11. **ไม่มี refresh token / logout API** ใช้การลบ localStorage ฝั่ง client
12. **Route guard เชื่อถือ role ใน localStorage** แต่ backend ยังตรวจสิทธิ์จริงทุก request
13. **สมัครสมาชิกได้เฉพาะ role assessee** บัญชี role อื่นต้องสร้างโดย admin
14. **ไม่มีระบบแจ้งเตือน/อีเมล** และไม่มี real-time update
15. **ไม่มี UI อัปโหลดลายเซ็น** แม้ backend รองรับ `purpose=signature`
16. **คะแนนและวันที่ขึ้นกับ timezone ของเบราว์เซอร์** การแสดงผลใช้วันที่แบบไทย แต่ข้อมูลจาก backend เป็น string

## Troubleshooting

- **เชื่อมต่อ API ไม่ได้**: ตรวจว่า backend รันที่ port 3000 และ `VITE_API_URL` ถูกต้อง
- **เห็นหน้าเปล่า/ค้างที่ login**: เปิด DevTools → Console/Network ตรวจว่าโหลด asset และเรียก `/auth/login` สำเร็จ
- **401 หลังรีเฟรช**: token อาจหมดอายุ ให้ login ใหม่
- **เปิด route ตรง ๆ แล้ว 404 บน production**: ตั้งค่า web server ให้ fallback ไป `index.html` (SPA)
- **อัปโหลดไฟล์ไม่ผ่าน**: ตรวจชนิดไฟล์ (PDF/JPG/JPEG/PNG) และขนาดไม่เกิน 5 MB
- **น้ำหนักรวมไม่ใช่ 100**: เปิดรอบไม่ได้ ต้องแก้ไขน้ำหนักตัวชี้วัดให้รวม 100 ก่อน

## ตรวจสอบคุณภาพก่อนส่งมอบ

```bash
cd frontend
npm run build
```

Build ต้องผ่านโดยไม่มี error และไฟล์ถูกสร้างใน `dist/`
