// backend/config/database.js

import mysql from 'mysql2/promise';

// connection pool ใช้ร่วมทั้งโปรเจกต์ — ทุก query เรียกผ่าน db.execute()
// dateStrings: true → DATE/DATETIME ส่งกลับเป็น string (กันปัญหา timezone)
// decimalNumbers: true → DECIMAL ส่งกลับเป็น number (ไม่ต้อง Number() ซ้ำ)
const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true,
    decimalNumbers: true
});

export default db;
