<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="page-title">แบบประเมิน</h2>
        <p class="page-subtitle">
          จัดการแบบประเมินตนเอง และงานที่ได้รับมอบหมายให้ประเมิน
        </p>
      </div>

      <RouterLink
        v-if="isStaff"
        :to="user?.role === 'chair' || user?.role === 'admin' ? '/approvals' : '/results'"
        class="btn-secondary"
      >
        {{ user?.role === 'chair' || user?.role === 'admin' ? 'ไปที่รายการรออนุมัติ' : 'ดูผลการประเมิน' }}
      </RouterLink>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <div class="mb-4 flex gap-2">
      <button
        type="button"
        class="rounded-lg px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'self'
            ? 'bg-blue-700 text-white'
            : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
        "
        @click="activeTab = 'self'"
      >
        แบบประเมินตนเอง
      </button>

      <button
        v-if="isEvaluator"
        type="button"
        class="rounded-lg px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'assigned'
            ? 'bg-blue-700 text-white'
            : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
        "
        @click="activeTab = 'assigned'"
      >
        งานที่ต้องประเมิน
      </button>
    </div>

    <Loading v-if="isLoading" />

    <template v-else>
      <div v-if="activeTab === 'self'">
        <div class="card card-body mb-6">
          <h3 class="text-base font-semibold text-slate-800">สร้างแบบประเมินตนเอง</h3>
          <p class="mt-1 text-sm text-slate-500">
            เลือกรอบที่เปิดประเมินอยู่ ระบบจะสร้างแบบประเมินให้เพียงหนึ่งฉบับต่อรอบ
          </p>

          <div class="mt-4 flex flex-wrap items-end gap-3">
            <div class="w-full sm:w-80">
              <label class="label" for="round_id">รอบประเมินที่เปิดอยู่</label>
              <select id="round_id" v-model="selectedRoundId" class="input">
                <option value="">-- เลือกรอบประเมิน --</option>
                <option v-for="round in openRounds" :key="round.id" :value="round.id">
                  {{ round.title }}
                </option>
              </select>
            </div>

            <button
              type="button"
              class="btn-primary"
              :disabled="isCreating || openRounds.length === 0"
              @click="handleCreateSelf"
            >
              {{ isCreating ? 'กำลังสร้าง...' : 'สร้างแบบประเมิน' }}
            </button>
          </div>

          <p v-if="openRounds.length === 0" class="mt-3 text-sm text-amber-700">
            ยังไม่มีรอบประเมินที่เปิดอยู่ กรุณารอเจ้าหน้าที่เปิดรอบประเมิน
          </p>
        </div>

        <div class="card">
          <div class="border-b border-slate-200 px-5 py-4">
            <h3 class="text-base font-semibold text-slate-800">แบบประเมินของฉัน</h3>
          </div>

          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>รอบประเมิน</th>
                  <th>สถานะ</th>
                  <th>คะแนนรวม</th>
                  <th>วันที่ส่ง</th>
                  <th class="text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in selfAssessments" :key="item.id">
                  <td class="font-medium text-slate-800">{{ item.round_title }}</td>
                  <td>
                    <span class="badge" :class="assessmentStatusInfo(item.status).className">
                      {{ assessmentStatusInfo(item.status).label }}
                    </span>
                  </td>
                  <td class="text-slate-600">{{ formatScore(item.total_score) }}</td>
                  <td class="text-slate-600">{{ formatDateTime(item.submitted_at) }}</td>
                  <td>
                    <div class="flex justify-end gap-2">
                      <RouterLink
                        :to="`/assessments/${item.id}`"
                        class="btn-secondary btn-sm"
                      >
                        ดูรายละเอียด
                      </RouterLink>
                      <RouterLink
                        v-if="canEdit(item.status)"
                        :to="{ name: 'assessment-self-form', params: { id: item.id } }"
                        class="btn-primary btn-sm"
                      >
                        กรอกแบบประเมิน
                      </RouterLink>
                    </div>
                  </td>
                </tr>
                <tr v-if="selfAssessments.length === 0">
                  <td colspan="5" class="empty-state">ยังไม่มีแบบประเมินตนเอง</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div v-if="activeTab === 'assigned' && isEvaluator">
        <div class="card">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h3 class="text-base font-semibold text-slate-800">งานที่ได้รับมอบหมาย</h3>
              <p class="text-xs text-slate-500">ข้อมูลจาก GET /api/assessments/assigned</p>
            </div>
            <p class="text-sm text-slate-500">{{ assignedAssessments.length }} รายการ</p>
          </div>

          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ผู้ถูกประเมิน</th>
                  <th>แผนก / ฝ่าย</th>
                  <th>รอบประเมิน</th>
                  <th>สถานะ</th>
                  <th>คะแนนรวม</th>
                  <th class="text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in assignedAssessments" :key="item.id">
                  <td class="font-medium text-slate-800">{{ item.assessee_name }}</td>
                  <td class="text-slate-600">{{ item.assessee_department }}</td>
                  <td class="text-slate-600">{{ item.round_title }}</td>
                  <td>
                    <span class="badge" :class="assessmentStatusInfo(item.status).className">
                      {{ assessmentStatusInfo(item.status).label }}
                    </span>
                  </td>
                  <td class="text-slate-600">{{ formatScore(item.total_score) }}</td>
                  <td>
                    <div class="flex justify-end gap-2">
                      <RouterLink
                        :to="`/assessments/${item.id}`"
                        class="btn-secondary btn-sm"
                      >
                        ดูรายละเอียด
                      </RouterLink>
                      <RouterLink
                        v-if="canEdit(item.status)"
                        :to="{ name: 'assessment-form', params: { id: item.id } }"
                        class="btn-primary btn-sm"
                      >
                        ให้คะแนน
                      </RouterLink>
                    </div>
                  </td>
                </tr>
                <tr v-if="assignedAssessments.length === 0">
                  <td colspan="6" class="empty-state">ยังไม่มีงานที่ได้รับมอบหมาย</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Loading from '../../components/Loading.vue'
import api, { getStoredUser } from '../../services/api'
import { assessmentStatusInfo, formatDateTime, formatScore } from '../../utils/format'

const router = useRouter()
const user = getStoredUser()

const isEvaluator = computed(() => user?.role === 'evaluator')
const isStaff = computed(() => ['admin', 'hr', 'chair'].includes(user?.role))

const activeTab = ref(isEvaluator.value ? 'assigned' : 'self')

const selfAssessments = ref([])
const assignedAssessments = ref([])
const rounds = ref([])
const selectedRoundId = ref('')

const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const isCreating = ref(false)

const openRounds = computed(() =>
  rounds.value.filter((round) => Number(round.is_open) === 1)
)

function canEdit(status) {
  return status === 'draft' || status === 'returned'
}

async function loadData() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const requests = [api.get('/assessments/self'), api.get('/rounds')]

    if (isEvaluator.value) {
      requests.push(api.get('/assessments/assigned'))
    }

    const results = await Promise.all(requests)

    selfAssessments.value = results[0].data.data.assessments || []
    rounds.value = results[1].data.data.rounds || []

    if (isEvaluator.value) {
      assignedAssessments.value = results[2].data.data.assessments || []
    }
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลแบบประเมินไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

async function handleCreateSelf() {
  message.value = ''
  errorMessage.value = ''

  if (!selectedRoundId.value) {
    errorMessage.value = 'กรุณาเลือกรอบประเมิน'
    return
  }

  isCreating.value = true

  try {
    const res = await api.post('/assessments/self', {
      round_id: Number(selectedRoundId.value),
    })

    router.push({
      name: 'assessment-self-form',
      params: { id: res.data.data.assessment.id },
    })
  } catch (err) {
    // Backend ตอบ 409 พร้อม assessment_id เมื่อมีแบบประเมินในรอบนี้แล้ว
    const existingId = err.response?.data?.data?.assessment_id

    if (err.response?.status === 409 && existingId) {
      router.push({ name: 'assessment-self-form', params: { id: existingId } })
      return
    }

    errorMessage.value = err.response?.data?.message || 'สร้างแบบประเมินไม่สำเร็จ'
  } finally {
    isCreating.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
/* หน้ารวมแบบประเมิน */
</style>
