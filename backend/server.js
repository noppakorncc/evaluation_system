// backend/server.js

import 'dotenv/config';
import app from './app.js';

const PORT = Number(process.env.PORT) || 3000;

// จุดเริ่มต้นของ server — อ่าน .env ก่อน แล้วค่อยเปิดพอร์ต
if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is missing in .env');
    process.exit(1);
}

app.listen(PORT, () => {
    console.log(`Server is running at PORT: ${PORT}`);
});
