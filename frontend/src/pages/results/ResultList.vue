<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="page-title">ผลการประเมิน</h2>
        <p class="page-subtitle">
          คะแนนสุดท้ายคำนวณจาก Backend (ค่าเฉลี่ยของผลที่อนุมัติแล้ว)
        </p>
      </div>

      <span class="badge bg-blue-50 text-blue-700">
        {{ isStaff ? 'ผลทั้งหน่วยงาน' : 'ผลของฉัน' }}
      </span>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <div v-if="isStaff" class="card card-body mb-6">
      <h3 class="text-base font-semibold text-slate-800">เปิดผลรายฉบับ</h3>
      <p class="mt-1 text-sm text-slate-500">
        Backend แสดงรายละเอียดผลเป็นรายแบบประเมิน กรุณาระบุรหัสแบบประเมิน (Assessment ID)
        ที่ต้องการตรวจสอบ
      </p>

      <form class="mt-3 flex flex-wrap items-end gap-3" @submit.prevent="openResultDetail">
        <div class="w-48">
          <label class="label" for="assessment_id">รหัสแบบประเมิน</label>
          <input
            id="assessment_id"
            v-model="assessmentIdInput"
            type="number"
            class="input"
            min="1"
            placeholder="เช่น 1"
          />
        </div>

        <button type="submit" class="btn-secondary" :disabled="!assessmentIdInput">
          ดูรายละเอียดผล
        </button>
      </form>
    </div>

    <div class="card">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <select v-if="isStaff" v-model="filterRoundId" class="input sm:max-w-xs">
          <option value="">ทุกรอบประเมิน</option>
          <option v-for="round in rounds" :key="round.id" :value="round.id">
            {{ round.title }}
          </option>
        </select>

        <p v-else class="text-sm text-slate-500">ผลการประเมินที่อนุมัติแล้ว</p>

        <p class="text-sm text-slate-500">ทั้งหมด {{ filteredResults.length }} รายการ</p>
      </div>

      <Loading v-if="isLoading" />

      <div v-else class="overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>รอบประเมิน</th>
              <th v-if="isStaff">ผู้ถูกประเมิน</th>
              <th v-if="isStaff">แผนก / ฝ่าย</th>
              <th>จำนวนผู้ประเมิน</th>
              <th>คะแนนสุดท้าย</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in filteredResults" :key="index">
              <td class="font-medium text-slate-800">{{ row.round_title }}</td>
              <td v-if="isStaff" class="text-slate-700">{{ row.assessee_name }}</td>
              <td v-if="isStaff" class="text-slate-600">{{ row.assessee_department }}</td>
              <td class="text-slate-600">{{ row.evaluator_count }}</td>
              <td>
                <span class="badge bg-emerald-100 text-emerald-700">
                  {{ formatScore(row.final_score) }}
                </span>
              </td>
            </tr>
            <tr v-if="filteredResults.length === 0">
              <td :colspan="isStaff ? 5 : 3" class="empty-state">
                ยังไม่มีผลการประเมินที่อนุมัติแล้ว
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Loading from '../../components/Loading.vue'
import api, { getStoredUser } from '../../services/api'
import { formatScore } from '../../utils/format'

const router = useRouter()
const user = getStoredUser()

const isStaff = computed(() => ['admin', 'hr', 'chair'].includes(user?.role))

const results = ref([])
const rounds = ref([])
const filterRoundId = ref('')
const assessmentIdInput = ref('')
const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)

const filteredResults = computed(() => {
  if (!filterRoundId.value) {
    return results.value
  }

  return results.value.filter(
    (row) => Number(row.round_id) === Number(filterRoundId.value)
  )
})

function openResultDetail() {
  if (!assessmentIdInput.value) {
    return
  }

  router.push(`/results/${assessmentIdInput.value}`)
}

async function loadResults() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const requests = [api.get(isStaff.value ? '/results' : '/results/me')]

    if (isStaff.value) {
      requests.push(api.get('/rounds'))
    }

    const response = await Promise.all(requests)

    results.value = response[0].data.data.results || []

    if (isStaff.value) {
      rounds.value = response[1].data.data.rounds || []
    }
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดผลการประเมินไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadResults)
</script>

<style scoped>
/* หน้ารายการผลการประเมิน */
</style>
