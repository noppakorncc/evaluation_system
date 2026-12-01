// ตัวช่วยแสดงผลภาษาไทย (ค่าที่ส่งไป Backend ยังเป็นค่าจริงเสมอ)

export const ROLE_OPTIONS = [
  { value: 'admin', label: 'ผู้ดูแลระบบ' },
  { value: 'hr', label: 'เจ้าหน้าที่ HR' },
  { value: 'chair', label: 'ประธานกรรมการ' },
  { value: 'evaluator', label: 'ผู้ประเมิน' },
  { value: 'assessee', label: 'ผู้รับการประเมิน' },
]

export function roleLabel(role) {
  const found = ROLE_OPTIONS.find((item) => item.value === role)
  return found ? found.label : role || '-'
}

export function formatDate(value) {
  if (!value) {
    return '-'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return String(value)
  }

  return new Intl.DateTimeFormat('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(value) {
  if (!value) {
    return '-'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return String(value)
  }

  return new Intl.DateTimeFormat('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatScore(value) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }

  return Number(value).toFixed(2)
}

export function typeLabel(type) {
  if (type === 'self') {
    return 'ประเมินตนเอง'
  }

  if (type === 'evaluator') {
    return 'ประเมินโดยผู้ประเมิน'
  }

  return type || '-'
}

// สถานะรอบประเมินคำนวณจาก is_open จริงของ Backend
// (Backend ไม่มีคอลัมน์ status จึงแยก "ฉบับร่าง" จากวันที่เริ่มต้น)
export function roundStatusInfo(round) {
  const notOpen = {
    key: 'closed',
    label: 'ปิดประเมิน',
    className: 'bg-slate-100 text-slate-600',
  }

  if (!round) {
    return notOpen
  }

  if (Number(round.is_open) === 1) {
    return {
      key: 'open',
      label: 'เปิดประเมิน',
      className: 'bg-emerald-100 text-emerald-700',
    }
  }

  const today = new Date()
  const todayText = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  if (round.start_date && todayText < round.start_date) {
    return {
      key: 'draft',
      label: 'ฉบับร่าง',
      className: 'bg-amber-100 text-amber-800',
    }
  }

  return notOpen
}

export function assessmentStatusInfo(status) {
  if (status === 'draft') {
    return { label: 'ฉบับร่าง', className: 'bg-amber-100 text-amber-800' }
  }

  if (status === 'submitted') {
    return { label: 'ส่งแล้ว', className: 'bg-blue-100 text-blue-700' }
  }

  if (status === 'approved') {
    return { label: 'อนุมัติแล้ว', className: 'bg-emerald-100 text-emerald-700' }
  }

  if (status === 'returned') {
    return { label: 'ส่งกลับแก้ไข', className: 'bg-rose-100 text-rose-700' }
  }

  return { label: status || '-', className: 'bg-slate-100 text-slate-600' }
}

export function assignmentStatusInfo(status) {
  if (status === 'submitted') {
    return { label: 'ส่งแล้ว', className: 'bg-blue-100 text-blue-700' }
  }

  if (status === 'pending') {
    return { label: 'รอดำเนินการ', className: 'bg-amber-100 text-amber-800' }
  }

  return { label: status || '-', className: 'bg-slate-100 text-slate-600' }
}
