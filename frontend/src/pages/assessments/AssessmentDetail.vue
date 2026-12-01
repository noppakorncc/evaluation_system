<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <RouterLink to="/assessments" class="text-sm text-blue-700 hover:underline">
          ← กลับไปหน้าแบบประเมิน
        </RouterLink>
        <h2 class="page-title mt-1">รายละเอียดแบบประเมิน</h2>
        <p class="page-subtitle">
          {{ assessment ? typeLabel(assessment.type) : 'กำลังโหลดข้อมูล' }}
        </p>
      </div>

      <div v-if="assessment" class="flex flex-wrap gap-2">
        <RouterLink
          v-if="canEdit"
          :to="
            assessment.type === 'self'
              ? { name: 'assessment-self-form', params: { id: assessment.id } }
              : { name: 'assessment-form', params: { id: assessment.id } }
          "
          class="btn-primary"
        >
          แก้ไขแบบประเมิน
        </RouterLink>

        <RouterLink
          v-if="assessment.type === 'evaluator' && assessment.status === 'approved'"
          :to="`/results/${assessment.id}`"
          class="btn-secondary"
        >
          ดูผลการประเมิน
        </RouterLink>
      </div>
    </div>

    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <Loading v-if="isLoading" />

    <template v-else-if="assessment">
      <div v-if="assessment.status === 'returned'" class="alert-warning">
        แบบประเมินนี้ถูกส่งกลับให้แก้ไข กรุณาแก้ไขและส่งอีกครั้ง
      </div>

      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="card card-body">
          <p class="text-sm text-slate-500">สถานะ</p>
          <span class="badge mt-2" :class="assessmentStatusInfo(assessment.status).className">
            {{ assessmentStatusInfo(assessment.status).label }}
          </span>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">คะแนนรวม (Backend คำนวณ)</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">
            {{ formatScore(assessment.total_score) }}
          </p>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">รอบประเมิน (รหัส)</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ assessment.round_id }}</p>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">วันที่ส่ง</p>
          <p class="mt-2 text-sm font-medium text-slate-800">
            {{ formatDateTime(assessment.submitted_at) }}
          </p>
        </div>
      </div>

      <div v-if="assessment.comment" class="card card-body mt-4">
        <p class="text-sm font-medium text-slate-700">ความคิดเห็นภาพรวม</p>
        <p class="mt-1 text-sm text-slate-600">{{ assessment.comment }}</p>
      </div>

      <div class="card mt-6">
        <div class="border-b border-slate-200 px-5 py-4">
          <h3 class="text-base font-semibold text-slate-800">คะแนนรายตัวชี้วัด</h3>
          <p class="text-xs text-slate-500">ตัวชี้วัดทั้งหมดของรอบประเมินนี้</p>
        </div>

        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>หัวข้อ / ตัวชี้วัด</th>
                <th>คะแนนเต็ม</th>
                <th>น้ำหนัก</th>
                <th>คะแนนที่ได้</th>
                <th>ความคิดเห็น</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="indicator in indicators" :key="indicator.id">
                <td>
                  <p class="text-xs text-slate-500">{{ indicator.topic_title }}</p>
                  <p class="font-medium text-slate-800">{{ indicator.title }}</p>
                </td>
                <td class="text-slate-600">{{ formatScore(indicator.max_score) }}</td>
                <td class="text-slate-600">{{ formatScore(indicator.weight) }}</td>
                <td class="font-medium text-slate-800">
                  {{ scoreOf(indicator.id) }}
                </td>
                <td class="text-slate-600">{{ commentOf(indicator.id) }}</td>
              </tr>
              <tr v-if="indicators.length === 0">
                <td colspan="5" class="empty-state">ยังไม่มีตัวชี้วัดในรอบประเมินนี้</td>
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
import { useRoute } from 'vue-router'
import Loading from '../../components/Loading.vue'
import api from '../../services/api'
import {
  assessmentStatusInfo,
  formatDateTime,
  formatScore,
  typeLabel,
} from '../../utils/format'

const route = useRoute()

const assessment = ref(null)
const indicators = ref([])
const scores = ref([])
const errorMessage = ref('')
const isLoading = ref(false)

const canEdit = computed(() => {
  if (!assessment.value) {
    return false
  }

  return assessment.value.status === 'draft' || assessment.value.status === 'returned'
})

function scoreOf(indicatorId) {
  const found = scores.value.find(
    (item) => Number(item.indicator_id) === Number(indicatorId)
  )

  return found ? formatScore(found.score) : '-'
}

function commentOf(indicatorId) {
  const found = scores.value.find(
    (item) => Number(item.indicator_id) === Number(indicatorId)
  )

  return found?.comment || '-'
}

async function loadAssessment() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const res = await api.get(`/assessments/${route.params.id}`)

    assessment.value = res.data.data.assessment
    indicators.value = res.data.data.indicators || []
    scores.value = res.data.data.scores || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดแบบประเมินไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadAssessment)
</script>

<style scoped>
/* หน้ารายละเอียดแบบประเมิน (อ่านอย่างเดียว) */
</style>
