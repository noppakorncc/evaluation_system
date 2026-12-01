<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="page-title">รายการรออนุมัติ</h2>
        <p class="page-subtitle">
          ผลการประเมินจากผู้ประเมินที่ส่งแล้วและรอประธานกรรมการพิจารณา
        </p>
      </div>

      <span class="badge bg-blue-50 text-blue-700">
        ทั้งหมด {{ approvals.length }} รายการ
      </span>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <div class="card">
      <Loading v-if="isLoading" />

      <div v-else class="overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>ผู้ถูกประเมิน</th>
              <th>ผู้ประเมิน</th>
              <th>รอบประเมิน</th>
              <th>คะแนนรวม</th>
              <th>วันที่ส่ง</th>
              <th class="text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in approvals" :key="item.id">
              <td class="font-medium text-slate-800">{{ item.assessee_name }}</td>
              <td class="text-slate-600">{{ item.evaluator_name }}</td>
              <td class="text-slate-600">{{ item.round_title }}</td>
              <td class="font-medium text-slate-800">{{ formatScore(item.total_score) }}</td>
              <td class="text-slate-600">{{ formatDateTime(item.submitted_at) }}</td>
              <td>
                <div class="flex justify-end gap-2">
                  <RouterLink
                    :to="`/assessments/${item.id}`"
                    class="btn-secondary btn-sm"
                  >
                    ดูแบบประเมิน
                  </RouterLink>
                  <RouterLink
                    :to="`/approvals/${item.id}`"
                    class="btn-primary btn-sm"
                  >
                    ตรวจสอบ / อนุมัติ
                  </RouterLink>
                </div>
              </td>
            </tr>
            <tr v-if="approvals.length === 0">
              <td colspan="6" class="empty-state">ไม่มีผลการประเมินที่รออนุมัติ</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import Loading from '../../components/Loading.vue'
import api from '../../services/api'
import { formatDateTime, formatScore } from '../../utils/format'

const route = useRoute()

const approvals = ref([])
const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)

async function loadApprovals() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const res = await api.get('/approvals')
    approvals.value = res.data.data.approvals || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดรายการรออนุมัติไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  if (route.query.done === 'approved') {
    message.value = 'อนุมัติผลการประเมินสำเร็จ'
  }

  if (route.query.done === 'returned') {
    message.value = 'ส่งกลับเพื่อแก้ไขสำเร็จ'
  }

  loadApprovals()
})
</script>

<style scoped>
/* หน้ารายการรออนุมัติ */
</style>
