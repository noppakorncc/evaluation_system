-- database/schema.sql
-- ระบบประเมินบุคลากร (Personnel Evaluation System)
-- Import ไฟล์นี้เพื่อสร้างฐานข้อมูลและตารางทั้งหมด

CREATE DATABASE IF NOT EXISTS evaluation_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE evaluation_db;

SET NAMES utf8mb4;

-- ลบตารางเดิมตามลำดับ FK
DROP TABLE IF EXISTS evidence_files;
DROP TABLE IF EXISTS assessment_scores;
DROP TABLE IF EXISTS assessments;
DROP TABLE IF EXISTS evaluator_assignments;
DROP TABLE IF EXISTS evaluation_indicators;
DROP TABLE IF EXISTS evaluation_topics;
DROP TABLE IF EXISTS evaluation_rounds;
DROP TABLE IF EXISTS users;

-- 1) ผู้ใช้งาน (ไม่มีตาราง teachers แล้ว)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    department VARCHAR(150) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'assessee'
);

-- 2) รอบการประเมิน
CREATE TABLE evaluation_rounds (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_open TINYINT(1) NOT NULL DEFAULT 0
);

-- 3) หัวข้อการประเมิน (อยู่ในรอบ)
CREATE TABLE evaluation_topics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    round_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    FOREIGN KEY (round_id) REFERENCES evaluation_rounds(id) ON DELETE CASCADE
);

-- 4) ตัวชี้วัด (อยู่ในหัวข้อ)
CREATE TABLE evaluation_indicators (
    id INT AUTO_INCREMENT PRIMARY KEY,
    topic_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    max_score DECIMAL(5,2) NOT NULL DEFAULT 5.00,
    weight DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    scale_type VARCHAR(20) NOT NULL DEFAULT 'score',   -- score | scale4 | yes_no
    level1_desc VARCHAR(255),                          -- คำอธิบายระดับ 1
    level2_desc VARCHAR(255),                          -- คำอธิบายระดับ 2
    level3_desc VARCHAR(255),                          -- คำอธิบายระดับ 3
    level4_desc VARCHAR(255),                          -- คำอธิบายระดับ 4
    required_evidence TEXT,                            -- หลักฐานที่ต้องแนบ
    FOREIGN KEY (topic_id) REFERENCES evaluation_topics(id) ON DELETE CASCADE
);

-- 5) การมอบหมายผู้ประเมิน
CREATE TABLE evaluator_assignments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    round_id INT NOT NULL,
    assessee_id INT NOT NULL,
    evaluator_id INT NOT NULL,
    committee_role VARCHAR(20) NOT NULL DEFAULT 'member',  -- chair | member
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    FOREIGN KEY (round_id) REFERENCES evaluation_rounds(id) ON DELETE CASCADE,
    FOREIGN KEY (assessee_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (evaluator_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_assignment (round_id, assessee_id, evaluator_id)
);

-- 6) แบบประเมิน (self และ evaluator ใช้ตารางเดียวกัน แยกด้วย type)
CREATE TABLE assessments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    round_id INT NOT NULL,
    assessee_id INT NOT NULL,
    evaluator_id INT NULL,
    assignment_id INT NULL UNIQUE,
    type VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    comment TEXT,
    total_score DECIMAL(6,2),
    submitted_at DATETIME,
    approved_at DATETIME,
    approver_id INT NULL,
    approver_comment TEXT,
    FOREIGN KEY (round_id) REFERENCES evaluation_rounds(id) ON DELETE CASCADE,
    FOREIGN KEY (assessee_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (evaluator_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (assignment_id) REFERENCES evaluator_assignments(id) ON DELETE CASCADE,
    FOREIGN KEY (approver_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 7) คะแนนรายตัวชี้วัด
CREATE TABLE assessment_scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    assessment_id INT NOT NULL,
    indicator_id INT NOT NULL,
    score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    comment TEXT,
    FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
    FOREIGN KEY (indicator_id) REFERENCES evaluation_indicators(id) ON DELETE CASCADE,
    UNIQUE KEY unique_score (assessment_id, indicator_id)
);

-- 8) ไฟล์หลักฐาน (แนบไฟล์ หรือแนบลิงก์ URL)
CREATE TABLE evidence_files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    assessment_id INT NULL,
    purpose VARCHAR(20) NOT NULL DEFAULT 'evidence',  -- evidence | signature
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NULL,
    file_size INT NULL,
    file_data LONGBLOB NULL,
    evidence_url VARCHAR(500) NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE
);
