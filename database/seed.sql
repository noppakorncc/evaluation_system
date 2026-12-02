-- database/seed.sql
-- ข้อมูลตัวอย่างสำหรับทดสอบ
-- รหัสผ่านของทุกบัญชี คือ 123456

USE evaluation_db;

SET NAMES utf8mb4;

INSERT INTO users (email, password_hash, full_name, department, role) VALUES
('admin@test.com', '$2b$10$jXxkbZyhol6tr2K/p3kFLeApWebCixKcIQ5.o92pZRmK8Yl4TjGYq', 'ผู้ดูแลระบบ', 'ฝ่ายไอที', 'admin'),
('hr@test.com', '$2b$10$jXxkbZyhol6tr2K/p3kFLeApWebCixKcIQ5.o92pZRmK8Yl4TjGYq', 'เจ้าหน้าที่ HR', 'ฝ่ายบุคคล', 'hr'),
('chair@test.com', '$2b$10$jXxkbZyhol6tr2K/p3kFLeApWebCixKcIQ5.o92pZRmK8Yl4TjGYq', 'ประธานกรรมการ', 'ผู้บริหาร', 'chair'),
('evaluator@test.com', '$2b$10$jXxkbZyhol6tr2K/p3kFLeApWebCixKcIQ5.o92pZRmK8Yl4TjGYq', 'ผู้ประเมิน ทดสอบ', 'ฝ่ายวิชาการ', 'evaluator'),
('assessee1@test.com', '$2b$10$jXxkbZyhol6tr2K/p3kFLeApWebCixKcIQ5.o92pZRmK8Yl4TjGYq', 'บุคลากร หนึ่ง', 'ฝ่ายวิชาการ', 'assessee'),
('assessee2@test.com', '$2b$10$jXxkbZyhol6tr2K/p3kFLeApWebCixKcIQ5.o92pZRmK8Yl4TjGYq', 'บุคลากร สอง', 'ฝ่ายวิชาการ', 'assessee');

INSERT INTO evaluation_rounds (title, start_date, end_date, is_open) VALUES
('รอบประเมินประจำปี 2569', '2026-01-01', '2026-12-31', 1);

INSERT INTO evaluation_topics (round_id, title, description) VALUES
(1, 'ด้านความรู้ความสามารถ', 'ประเมินความรู้และทักษะที่ใช้ในการปฏิบัติงาน'),
(1, 'ด้านผลการปฏิบัติงาน', 'ประเมินผลงานและคุณภาพงาน');

INSERT INTO evaluation_indicators
(topic_id, title, description, max_score, weight, scale_type, level1_desc, level2_desc, level3_desc, level4_desc, required_evidence) VALUES
(1, 'ความรู้ในงานที่รับผิดชอบ', 'มีความรู้ความเข้าใจในงานที่ปฏิบัติ', 4.00, 30.00, 'scale4',
 'รู้น้อยมาก ต้องให้คำแนะนำทุกครั้ง',
 'รู้บ้าง ทำได้เมื่อมีคนแนะนำ',
 'รู้ดี ทำได้เองเป็นส่วนใหญ่',
 'รู้ลึก ทำได้เองและสอนผู้อื่นได้',
 'สำเนาวุฒิบัตร หรือใบรับรองการอบรม'),
(1, 'ทักษะการแก้ปัญหา', 'สามารถแก้ไขปัญหาในการทำงานได้', 4.00, 20.00, 'scale4',
 'แก้ไขปัญหาไม่ได้ ต้องให้ผู้อื่นช่วยทุกครั้ง',
 'แก้ไขปัญหาได้เมื่อมีผู้ชี้แนะ',
 'แก้ไขปัญหาได้เองในสถานการณ์ปกติ',
 'แก้ไขปัญหาได้เองในสถานการณ์ที่ซับซ้อน',
 'รายงานสรุปปัญหาที่เคยแก้ไข 1 เรื่อง'),
(2, 'ปริมาณและคุณภาพของงาน', 'ผลงานมีปริมาณและคุณภาพตามเป้าหมาย', 1.00, 30.00, 'yes_no',
 NULL, NULL, NULL, NULL,
 'รายงานผลการปฏิบัติงาน'),
(2, 'ความตรงต่อเวลา', 'ส่งงานตรงตามกำหนดเวลา', 4.00, 20.00, 'scale4',
 'ส่งช้ากว่ากำหนดบ่อยครั้ง',
 'ส่งช้าบ้างเป็นบางครั้ง',
 'ส่งตรงกำหนดเป็นส่วนใหญ่',
 'ส่งตรงกำหนดทุกครั้ง',
 'ตารางการส่งงาน');

INSERT INTO evaluator_assignments (round_id, assessee_id, evaluator_id, committee_role, status) VALUES
(1, 5, 4, 'chair', 'pending'),
(1, 6, 4, 'member', 'pending');

INSERT INTO assessments (round_id, assessee_id, evaluator_id, assignment_id, type, status) VALUES
(1, 5, 4, 1, 'evaluator', 'draft'),
(1, 6, 4, 2, 'evaluator', 'draft');
