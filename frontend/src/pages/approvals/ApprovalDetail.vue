<template>
  <div>
    <div class="mb-6">
      <RouterLink to="/approvals" class="text-sm text-blue-700 hover:underline">
        ← กลับไปรายการรออนุมัติ
      </RouterLink>
      <h2 class="page-title mt-1">ตรวจสอบผลการประเมิน</h2>
      <p class="page-subtitle">
        ตรวจสอบคะแนนรายตัวชี้วัดก่อนอนุมัติหรือส่งกลับให้แก้ไข
      </p>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <Loading v-if="isLoading" />

    <template v-else-if="assessment">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="card card-body">
          <p class="text-sm text-slate-500">ผู้ถูกประเมิน</p>
          <p class="mt-2 font-medium text-slate-900">{{ assessment.assessee_name }}</p>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">ผู้ประเมิน</p>
          <p class="mt-2 font-medium text-slate-900">{{ assessment.evaluator_name }}</p>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">รอบประเมิน</p>
          <p class="mt-2 font-medium text-slate-900">{{ assessment.round_title }}</p>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">คะแนนรวม (Backend คำนวณ)</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">
            {{ formatScore(assessment.total_score) }}
          </p>
        </div>
      </div>

      <div v-if="assessment.comment" class="card card-body mt-4">
        <p class="text-sm font-medium text-slate-700">ความคิดเห็นของผู้ประเมิน</p>
        <p class="mt-1 text-sm text-slate-600">{{ assessment.comment }}</p>
      </div>

      <div class="card mt-6">
        <div class="border-b border-slate-200 px-5 py-4">
          <h3 class="text-base font-semibold text-slate-800">คะแนนรายตัวชี้วัด</h3>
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
                <td colspan="6" class="empty-state">ไม่พบคะแนนในแบบประเมินนี้</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card card-body mt-6">
        <h3 class="text-base font-semibold text-slate-800">การพิจารณา</h3>

        <div class="mt-4">
          <label class="label" for="approver_comment">ความคิดเห็นของผู้อนุมัติ</label>
          <textarea
            id="approver_comment"
            v-model="approverComment"
            class="input"
            rows="3"
            placeholder="ระบุความคิดเห็น (จำเป็นเมื่อส่งกลับให้แก้ไข)"
          ></textarea>
        </div>

        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            class="btn-secondary"
            :disabled="isApproving || isReturning"
            @click="confirmReturnOpen = true"
          >
            {{ isReturning ? 'กำลังส่งกลับ...' : 'ส่งกลับให้แก้ไข' }}
          </button>

          <button
            type="button"
            class="btn-primary"
            :disabled="isApproving || isReturning"
            @click="confirmApproveOpen = true"
          >
            {{ isApproving ? 'กำลังอนุมัติ...' : 'อนุมัติผลการประเมิน' }}
          </button>
        </div>
      </div>

      <ConfirmDialog
        :show="confirmApproveOpen"
        title="อนุมัติผลการประเมิน"
        message="เมื่ออนุมัติแล้ว ผลนี้จะถูกนำไปคำนวณคะแนนสุดท้ายของบุคลากร ต้องการอนุมัติหรือไม่"
        confirm-text="ยืนยันการอนุมัติ"
        :danger="false"
        :is-loading="isApproving"
        @cancel="confirmApproveOpen = false"
        @confirm="handleApprove"
      />

      <ConfirmDialog
        :show="confirmReturnOpen"
        title="ส่งกลับให้แก้ไข"
        message="ผู้ประเมินจะสามารถแก้ไขแบบประเมินนี้ได้อีกครั้ง ต้องการส่งกลับหรือไม่"
        confirm-text="ยืนยันการส่งกลับ"
        :is-loading="isReturning"
        @cancel="confirmReturnOpen = false"
        @confirm="handleReturn"
      />
    </template>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Loading from '../../components/Loading.vue'
import ConfirmDialog from '../../components/ConfirmDialog.vue'
import api from '../../services/api'
import { formatScore } from '../../utils/format'

const route = useRoute()
const router = useRouter()

const assessment = ref(null)
const scores = ref([])
const approverComment = ref('')
const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const isApproving = ref(false)
const isReturning = ref(false)
const confirmApproveOpen = ref(false)
const confirmReturnOpen = ref(false)

function weightedScore(row) {
  const maxScore = Number(row.max_score)

  if (!maxScore) {
    return '-'
  }

  return ((Number(row.score) / maxScore) * Number(row.weight)).toFixed(2)
}

async function loadApproval() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const res = await api.get(`/approvals/${route.params.id}`)
    assessment.value = res.data.data.assessment
    scores.value = res.data.data.scores || []
    approverComment.value = res.data.data.assessment.approver_comment || ''
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลการอนุมัติไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

async function handleApprove() {
  isApproving.value = true
  message.value = ''
  errorMessage.value = ''

  try {
    await api.post(`/approvals/${route.params.id}/approve`, {
      approver_comment: approverComment.value,
    })

    confirmApproveOpen.value = false
    router.push({ name: 'approvals', query: { done: 'approved' } })
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'อนุมัติผลการประเมินไม่สำเร็จ'
    confirmApproveOpen.value = false
  } finally {
    isApproving.value = false
  }
}

async function handleReturn() {
  message.value = ''
  errorMessage.value = ''

  if (!approverComment.value.trim()) {
    errorMessage.value = 'กรุณาระบุเหตุผลที่ส่งกลับให้แก้ไข'
    confirmReturnOpen.value = false
    return
  }

  isReturning.value = true

  try {
    await api.post(`/approvals/${route.params.id}/return`, {
      approver_comment: approverComment.value,
    })

    confirmReturnOpen.value = false
    router.push({ name: 'approvals', query: { done: 'returned' } })
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'ส่งกลับให้แก้ไขไม่สำเร็จ'
    confirmReturnOpen.value = false
  } finally {
    isReturning.value = false
  }
}

onMounted(loadApproval)
</script>

<style scoped>
/* หน้าตรวจสอบและอนุมัติผล */
</style>
