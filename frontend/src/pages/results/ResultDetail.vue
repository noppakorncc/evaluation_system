<template>
  <div>
    <div class="mb-6">
      <RouterLink to="/results" class="text-sm text-blue-700 hover:underline">
        ← กลับไปหน้าผลการประเมิน
      </RouterLink>
      <h2 class="page-title mt-1">รายละเอียดผลการประเมิน</h2>
      <p class="page-subtitle">
        แสดงคะแนนรายตัวชี้วัดของแบบประเมินที่อนุมัติแล้ว
      </p>
    </div>

    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <Loading v-if="isLoading" />

    <template v-else-if="result">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="card card-body">
          <p class="text-sm text-slate-500">ผู้ถูกประเมิน</p>
          <p class="mt-2 font-medium text-slate-900">{{ result.assessee_name }}</p>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">ผู้ประเมิน</p>
          <p class="mt-2 font-medium text-slate-900">{{ result.evaluator_name }}</p>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">รอบประเมิน</p>
          <p class="mt-2 font-medium text-slate-900">{{ result.round_title }}</p>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">คะแนนรวม (Backend คำนวณ)</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">
            {{ formatScore(result.total_score) }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            อนุมัติเมื่อ {{ formatDateTime(result.approved_at) }}
          </p>
        </div>
      </div>

      <div v-if="result.approver_comment" class="card card-body mt-4">
        <p class="text-sm font-medium text-slate-700">ความคิดเห็นของผู้อนุมัติ</p>
        <p class="mt-1 text-sm text-slate-600">{{ result.approver_comment }}</p>
      </div>

      <div class="card mt-6">
        <div class="border-b border-slate-200 px-5 py-4">
          <h3 class="text-base font-semibold text-slate-800">คะแนนแยกตามหัวข้อ</h3>
          <p class="text-xs text-slate-500">
            คอลัมน์ถ่วงน้ำหนักคำนวณตามสูตรของ Backend: (score / max_score) × weight
          </p>
        </div>

        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>หัวข้อ / ตัวชี้วัด</th>
                <th>คะแนนเต็ม</th>
                <th>น้ำหนัก</th>
                <th>คะแนน</th>
                <th>ถ่วงน้ำหนัก</th>
                <th>ความคิดเห็น</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in scores" :key="index">
                <td>
                  <p class="text-xs text-slate-500">{{ row.topic_title }}</p>
                  <p class="font-medium text-slate-800">{{ row.indicator_title }}</p>
                </td>
                <td class="text-slate-600">{{ formatScore(row.max_score) }}</td>
                <td class="text-slate-600">{{ formatScore(row.weight) }}</td>
                <td class="font-medium text-slate-800">{{ formatScore(row.score) }}</td>
                <td class="text-slate-600">{{ weightedScore(row) }}</td>
                <td class="text-slate-600">{{ row.comment || '-' }}</td>
              </tr>
              <tr v-if="scores.length === 0">
                <td colspan="6" class="empty-state">ไม่พบคะแนนในผลการประเมินนี้</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="alert-info mt-4">
        คะแนนรวมของผลการประเมินเป็นค่าที่ Backend คำนวณและบันทึกไว้
        Frontend แสดงค่าตามที่ได้รับโดยไม่คำนวณซ้ำ
      </div>
    </template>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import Loading from '../../components/Loading.vue'
import api from '../../services/api'
import { formatDateTime, formatScore } from '../../utils/format'

const route = useRoute()

const result = ref(null)
const scores = ref([])
const errorMessage = ref('')
const isLoading = ref(false)

function weightedScore(row) {
  const maxScore = Number(row.max_score)

  if (!maxScore) {
    return '-'
  }

  return ((Number(row.score) / maxScore) * Number(row.weight)).toFixed(2)
}

async function loadResult() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const res = await api.get(`/results/${route.params.id}`)
    result.value = res.data.data.result
    scores.value = res.data.data.scores || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดผลการประเมินไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadResult)
</script>

<style scoped>
/* หน้ารายละเอียดผลรายฉบับ */
</style>
