export const roleLabels = {
    admin: 'ผู้ดูแลระบบ',
    hr: 'เจ้าหน้าที่ HR',
    assessee: 'ผู้รับการประเมิน',
    evaluator: 'ผู้ประเมิน',
    chair: 'ประธานกรรมการ'
};

export const committeeLabels = {
    chair: 'ประธานกรรมการ',
    member: 'กรรมการ'
};

export const scaleLabels = {
    score: 'ให้คะแนนอิสระ',
    scale4: 'สเกล 1–4',
    yes_no: 'มี / ไม่มี'
};

export function formatDate(value) {
    if (!value) {
        return '-';
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [year, month, day] = value.split('-').map(Number);
        return new Date(year, month - 1, day).toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

export function formatDateTime(value) {
    if (!value) {
        return '-';
    }

    const normalized = value.includes(' ') ? value.replace(' ', 'T') : value;
    const date = new Date(normalized);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

export function formatScore(value) {
    if (value === null || value === undefined || value === '') {
        return '-';
    }

    const number = Number(value);

    if (Number.isNaN(number)) {
        return '-';
    }

    return number.toFixed(2);
}

export function formatFileSize(value) {
    if (!value) {
        return '';
    }

    if (value < 1024) {
        return `${value} B`;
    }

    if (value < 1024 * 1024) {
        return `${(value / 1024).toFixed(1)} KB`;
    }

    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function roundStatus(round) {
    if (Number(round.is_open) === 1) {
        return 'open';
    }

    const today = new Date().toISOString().slice(0, 10);

    if (round.start_date && today < round.start_date) {
        return 'upcoming';
    }

    if (round.end_date && today > round.end_date) {
        return 'ended';
    }

    return 'closed';
}

export function isSafeUrl(url) {
    return /^https?:\/\//i.test(url || '');
}

export function getErrorMessage(err, fallback = 'เกิดข้อผิดพลาด กรุณาลองใหม่') {
    if (err.response?.status >= 500) {
        return 'เกิดข้อผิดพลาดจากเซิร์ฟเวอร์';
    }

    if (err.response?.data?.message) {
        return err.response.data.message;
    }

    if (err.request) {
        return 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้';
    }

    return fallback;
}

export function getStoredUser() {
    try {
        return JSON.parse(localStorage.getItem('user')) || {};
    } catch {
        return {};
    }
}

export function setAuth(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('role', user.role);
    localStorage.setItem('user', JSON.stringify(user));
}

export function clearAuth() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('user');
}
