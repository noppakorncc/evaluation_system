<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="page-title">ยินดีต้อนรับ {{ user?.full_name || '' }}</h2>
        <p class="page-subtitle">
          {{ roleLabel(user?.role) }} · {{ user?.department || '-' }}
        </p>
      </div>

      <span class="badge bg-blue-50 text-blue-700">
        ข้อมูลจากระบบประเมินบุคลากร
      </span>
    </div>

    <div v-if="errorMessage" class="alert-error">{{ errorMessage }}</div>

    <Loading v-if="isLoading" />

    <template v-else>
      <!-- สถิติตามสิทธิ์ของผู้ใช้งาน (Backend ส่งค่าตาม Role) -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="card in cards" :key="card.label" class="card card-body">
          <p class="text-sm text-slate-500">{{ card.label }}</p>
          <p class="mt-2 text-3xl font-semibold text-slate-900">{{ card.value }}</p>
          <p class="mt-1 text-xs text-slate-400">{{ card.note }}</p>
        </div>
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-3">
        <div class="card lg:col-span-2">
          <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 class="text-base font-semibold text-slate-800">รอบการประเมินล่าสุด</h3>
              <p class="text-xs text-slate-500">ข้อมูลจาก GET /api/rounds</p>
            </div>
            <RouterLink to="/rounds" class="text-sm font-medium text-blue-700 hover:underline">
              ดูทั้งหมด
            </RouterLink>
          </div>

          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>รอบประเมิน</th>
                  <th>ช่วงวันที่</th>
                  <th>สถานะ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="round in recentRounds" :key="round.id">
                  <td class="font-medium text-slate-800">
                    <RouterLink
                      :to="`/rounds/${round.id}`"
                      class="hover:text-blue-700 hover:underline"
                    >
                      {{ round.title }}
                    </RouterLink>
                  </td>
                  <td class="text-slate-600">
                    {{ formatDate(round.start_date) }} - {{ formatDate(round.end_date) }}
                  </td>
                  <td>
                    <span class="badge" :class="roundStatusInfo(round).className">
                      {{ roundStatusInfo(round).label }}
                    </span>
                  </td>
                </tr>
                <tr v-if="recentRounds.length === 0">
                  <td colspan="3" class="empty-state">ยังไม่มีรอบการประเมินในระบบ</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card card-body">
          <h3 class="text-base font-semibold text-slate-800">ทางลัด</h3>
          <p class="mt-1 text-xs text-slate-500">เมนูที่ใช้งานบ่อยตามสิทธิ์ของคุณ</p>

          <div class="mt-4 space-y-2">
            <RouterLink
              v-for="action in quickActions"
              :key="action.to"
              :to="action.to"
              class="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
            >
              <span>{{ action.label }}</span>
              <span aria-hidden="true">→</span>
            </RouterLink>
          </div>

          <div class="mt-5 rounded-lg bg-slate-50 p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
              ขั้นตอนการประเมิน
            </p>
            <ol class="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-slate-600">
              <li v-for="step in workflowSteps" :key="step">{{ step }}</li>
            </ol>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Loading from '../components/Loading.vue'
import api, { getStoredUser } from '../services/api'
import { formatDate, roleLabel, roundStatusInfo } from '../utils/format'

const user = getStoredUser()

const stats = ref({})
const rounds = ref([])
const errorMessage = ref('')
const isLoading = ref(false)

const cards = computed(() => {
  const role = user?.role

  if (role === 'assessee') {
    return [
      {
        label: 'แบบประเมินตนเองทั้งหมด',
        value: stats.value.self_total ?? 0,
        note: 'แบบประเมินที่สร้างไว้',
      },
      {
        label: 'ส่งแบบประเมินแล้ว',
        value: stats.value.self_submitted ?? 0,
        note: 'สถานะส่งแล้ว',
      },
      {
        label: 'ผลที่อนุมัติแล้ว',
        value: stats.value.approved_results ?? 0,
        note: 'ผลจากผู้ประเมินที่ผ่านการอนุมัติ',
      },
    ]
  }

  if (role === 'evaluator') {
    return [
      {
        label: 'งานที่ได้รับมอบหมาย',
        value: stats.value.assigned_total ?? 0,
        note: 'แบบประเมินที่ต้องให้คะแนน',
      },
      {
        label: 'ฉบับร่าง',
        value: stats.value.draft_total ?? 0,
        note: 'ยังไม่ส่งผลการประเมิน',
      },
      {
        label: 'ส่งผลแล้ว',
        value: stats.value.submitted_total ?? 0,
        note: 'รอประธานอนุมัติ',
      },
    ]
  }

  return [
    {
      label: 'บุคลากรทั้งหมด',
      value: stats.value.total_users ?? 0,
      note: 'บัญชีผู้ใช้งานในระบบ',
    },
    {
      label: 'รอบการประเมิน',
      value: stats.value.total_rounds ?? 0,
      note: 'รอบทั้งหมดในระบบ',
    },
    {
      label: 'รอการประเมิน (ฉบับร่าง)',
      value: stats.value.pending_assessments ?? 0,
      note: 'แบบประเมินที่ยังไม่ส่ง',
    },
    {
      label: 'ส่งแล้ว / อนุมัติแล้ว',
      value: `${stats.value.submitted_assessments ?? 0} / ${stats.value.approved_assessments ?? 0}`,
      note: 'สถานะแบบประเมินโดยผู้ประเมิน',
    },
  ]
})

const recentRounds = computed(() => rounds.value.slice(0, 5))

const quickActions = computed(() => {
  const role = user?.role

  if (role === 'admin' || role === 'hr') {
    return [
      { to: '/rounds/create', label: 'สร้างรอบการประเมิน' },
      { to: '/topics', label: 'จัดการหัวข้อและตัวชี้วัด' },
      { to: '/assignments', label: 'มอบหมายผู้ประเมิน' },
      { to: '/reports', label: 'ดูรายงานผลการประเมิน' },
    ]
  }

  if (role === 'chair') {
    return [
      { to: '/approvals', label: 'ตรวจสอบผลรออนุมัติ' },
      { to: '/results', label: 'ดูผลการประเมิน' },
      { to: '/reports', label: 'ดูรายงานผลการประเมิน' },
    ]
  }

  if (role === 'evaluator') {
    return [
      { to: '/assessments', label: 'งานที่ต้องประเมิน' },
      { to: '/results', label: 'ผลการประเมินของฉัน' },
      { to: '/rounds', label: 'ดูรอบการประเมิน' },
    ]
  }

  return [
    { to: '/assessments', label: 'แบบประเมินตนเอง' },
    { to: '/results', label: 'ผลการประเมินของฉัน' },
    { to: '/rounds', label: 'ดูรอบการประเมิน' },
  ]
})

const workflowSteps = computed(() => {
  const role = user?.role

  if (role === 'admin' || role === 'hr') {
    return [
      'สร้างรอบประเมินและกำหนดช่วงวันที่',
      'สร้างหัวข้อและตัวชี้วัด ให้น้ำหนักรวมเท่ากับ 100',
      'มอบหมายผู้ประเมินให้ผู้รับการประเมิน',
      'เปิดรอบประเมินเพื่อให้บุคลากรประเมินตนเอง',
    ]
  }

  if (role === 'chair') {
    return [
      'รอผู้ประเมินส่งผลการประเมิน',
      'ตรวจสอบคะแนนรายตัวชี้วัดและความคิดเห็น',
      'อนุมัติผล หรือส่งกลับให้แก้ไขพร้อมเหตุผล',
    ]
  }

  if (role === 'evaluator') {
    return [
      'เปิดงานที่ได้รับมอบหมาย',
      'ให้คะแนนทุกตัวชี้วัดและแนบหลักฐาน',
      'บันทึกฉบับร่าง หรือส่งผลการประเมิน',
    ]
  }

  return [
    'สร้างแบบประเมินตนเองในรอบที่เปิด',
    'ให้คะแนนและแนบหลักฐานประกอบ',
    'ส่งแบบประเมินให้คณะกรรมการพิจารณา',
  ]
})

async function loadDashboard() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const [dashboardRes, roundsRes] = await Promise.all([
      api.get('/dashboard'),
      api.get('/rounds'),
    ])

    stats.value = dashboardRes.data.data.dashboard || {}
    rounds.value = roundsRes.data.data.rounds || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลแดชบอร์ดไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadDashboard)
</script>

<style scoped>
/* แดชบอร์ดแสดงสถิติแยกตาม Role */
</style>
