<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="page-title">รายงานผลการประเมิน</h2>
        <p class="page-subtitle">
          สรุปผลการประเมินและความคืบหน้าการประเมินจากข้อมูลจริงในระบบ
        </p>
      </div>

      <button type="button" class="btn-secondary" :disabled="isLoading" @click="loadData">
        โหลดข้อมูลใหม่
      </button>
    </div>

    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="card card-body">
        <p class="text-sm text-slate-500">ผลที่อนุมัติแล้ว</p>
        <p class="mt-2 text-3xl font-semibold text-slate-900">{{ results.length }}</p>
        <p class="mt-1 text-xs text-slate-400">รายการผลการประเมิน</p>
      </div>

      <div class="card card-body">
        <p class="text-sm text-slate-500">การมอบหมายทั้งหมด</p>
        <p class="mt-2 text-3xl font-semibold text-slate-900">{{ assignments.length }}</p>
        <p class="mt-1 text-xs text-slate-400">รายการมอบหมายผู้ประเมิน</p>
      </div>

      <div class="card card-body">
        <p class="text-sm text-slate-500">ส่งผลแล้ว</p>
        <p class="mt-2 text-3xl font-semibold text-emerald-600">{{ submittedCount }}</p>
        <p class="mt-1 text-xs text-slate-400">รอการอนุมัติจากประธาน</p>
      </div>

      <div class="card card-body">
        <p class="text-sm text-slate-500">ยังไม่ส่งผล</p>
        <p class="mt-2 text-3xl font-semibold text-amber-600">{{ pendingCount }}</p>
        <p class="mt-1 text-xs text-slate-400">อยู่ระหว่างการประเมิน</p>
      </div>
    </div>

    <div class="mt-6 flex flex-wrap gap-2">
      <button
        type="button"
        class="rounded-lg px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'results'
            ? 'bg-blue-700 text-white'
            : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
        "
        @click="activeTab = 'results'"
      >
        รายงานผลการประเมิน
      </button>

      <button
        type="button"
        class="rounded-lg px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'progress'
            ? 'bg-blue-700 text-white'
            : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
        "
        @click="activeTab = 'progress'"
      >
        รายงานความคืบหน้า
      </button>
    </div>

    <Loading v-if="isLoading" />

    <template v-else>
      <div v-if="activeTab === 'results'" class="card mt-4">
        <div class="grid gap-3 border-b border-slate-200 px-5 py-4 sm:grid-cols-3">
          <div>
            <label class="label" for="roundFilter">รอบประเมิน</label>
            <select id="roundFilter" v-model="filterRoundId" class="input">
              <option value="">ทุกรอบประเมิน</option>
              <option v-for="round in rounds" :key="round.id" :value="round.id">
                {{ round.title }}
              </option>
            </select>
          </div>

          <div>
            <label class="label" for="departmentFilter">แผนก / ฝ่าย</label>
            <select id="departmentFilter" v-model="filterDepartment" class="input">
              <option value="">ทุกแผนก</option>
              <option v-for="department in departments" :key="department" :value="department">
                {{ department }}
              </option>
            </select>
          </div>

          <div>
            <label class="label" for="keyword">ค้นหาชื่อบุคลากร</label>
            <input
              id="keyword"
              v-model="keyword"
              type="text"
              class="input"
              placeholder="พิมพ์ชื่อเพื่อค้นหา"
            />
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>รอบประเมิน</th>
                <th>ผู้ถูกประเมิน</th>
                <th>แผนก / ฝ่าย</th>
                <th>จำนวนผู้ประเมิน</th>
                <th>คะแนนสุดท้าย</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in filteredResults" :key="index">
                <td class="text-slate-700">{{ row.round_title }}</td>
                <td class="font-medium text-slate-800">{{ row.assessee_name }}</td>
                <td class="text-slate-600">{{ row.assessee_department }}</td>
                <td class="text-slate-600">{{ row.evaluator_count }}</td>
                <td>
                  <span class="badge bg-emerald-100 text-emerald-700">
                    {{ formatScore(row.final_score) }}
                  </span>
                </td>
              </tr>
              <tr v-if="filteredResults.length === 0">
                <td colspan="5" class="empty-state">ไม่พบข้อมูลตามเงื่อนไขที่เลือก</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-else class="card mt-4">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 class="text-base font-semibold text-slate-800">ความคืบหน้าการประเมิน</h3>
            <p class="text-xs text-slate-500">ข้อมูลจาก GET /api/assignments</p>
          </div>

          <select v-model="filterProgressRoundId" class="input sm:max-w-xs">
            <option value="">ทุกรอบประเมิน</option>
            <option v-for="round in rounds" :key="round.id" :value="round.id">
              {{ round.title }}
            </option>
          </select>
        </div>

        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>รอบประเมิน</th>
                <th>ผู้ถูกประเมิน</th>
                <th>ผู้ประเมิน</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredAssignments" :key="item.id">
                <td class="text-slate-700">{{ item.round_title }}</td>
                <td class="font-medium text-slate-800">{{ item.assessee_name }}</td>
                <td class="text-slate-600">{{ item.evaluator_name }}</td>
                <td>
                  <span class="badge" :class="assignmentStatusInfo(item.status).className">
                    {{ assignmentStatusInfo(item.status).label }}
                  </span>
                </td>
              </tr>
              <tr v-if="filteredAssignments.length === 0">
                <td colspan="4" class="empty-state">ไม่พบรายการมอบหมายตามเงื่อนไข</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Loading from '../../components/Loading.vue'
import api from '../../services/api'
import { assignmentStatusInfo, formatScore } from '../../utils/format'

const activeTab = ref('results')

const results = ref([])
const assignments = ref([])
const rounds = ref([])

const filterRoundId = ref('')
const filterProgressRoundId = ref('')
const filterDepartment = ref('')
const keyword = ref('')

const errorMessage = ref('')
const isLoading = ref(false)

const submittedCount = computed(
  () => assignments.value.filter((item) => item.status === 'submitted').length
)

const pendingCount = computed(
  () => assignments.value.filter((item) => item.status === 'pending').length
)

const departments = computed(() => {
  const list = results.value.map((row) => row.assessee_department).filter(Boolean)
  return [...new Set(list)]
})

const filteredResults = computed(() => {
  const search = keyword.value.trim().toLowerCase()

  return results.value.filter((row) => {
    const matchRound =
      !filterRoundId.value || Number(row.round_id) === Number(filterRoundId.value)
    const matchDepartment =
      !filterDepartment.value || row.assessee_department === filterDepartment.value
    const matchKeyword =
      !search || (row.assessee_name || '').toLowerCase().includes(search)

    return matchRound && matchDepartment && matchKeyword
  })
})

const filteredAssignments = computed(() => {
  if (!filterProgressRoundId.value) {
    return assignments.value
  }

  return assignments.value.filter(
    (item) => Number(item.round_id) === Number(filterProgressRoundId.value)
  )
})

async function loadData() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const [resultsRes, assignmentsRes, roundsRes] = await Promise.all([
      api.get('/results'),
      api.get('/assignments'),
      api.get('/rounds'),
    ])

    results.value = resultsRes.data.data.results || []
    assignments.value = assignmentsRes.data.data.assignments || []
    rounds.value = roundsRes.data.data.rounds || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลรายงานไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
/* หน้ารายงาน */
</style>
