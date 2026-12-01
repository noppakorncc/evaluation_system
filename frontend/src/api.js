import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
});

// แนบ JWT ให้ทุก request อัตโนมัติ
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// token หมดอายุ / ไม่มีสิทธิ์ → ล้างข้อมูลและกลับหน้า login
api.interceptors.response.use(
    (response) => response,
    (err) => {
        const isLoginRequest = err.config?.url?.includes('/auth/login');

        if (err.response?.status === 401 && !isLoginRequest) {
            localStorage.removeItem('token');
            localStorage.removeItem('role');
            localStorage.removeItem('user');
            window.location.href = '/login?expired=1';
        }

        return Promise.reject(err);
    }
);

export default api;
