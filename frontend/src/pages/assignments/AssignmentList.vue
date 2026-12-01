<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="page-title">มอบหมายผู้ประเมิน</h2>
        <p class="page-subtitle">
          เลือกผู้ถูกประเมินและผู้ประเมินในแต่ละรอบ ระบบจะสร้างแบบประเมินให้อัตโนมัติ
        </p>
      </div>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <div v-if="canManage" class="card card-body mb-6">
      <h3 class="text-base font-semibold text-slate-800">มอบหมายใหม่</h3>

      <form class="mt-4 grid gap-4 lg:grid-cols-3" @submit.prevent="handleCreate">
        <div>
          <label class="label" for="round_id">รอบประเมิน</label>
          <select id="round_id" v-model="form.round_id" class="input" required>
            <option value="">-- เลือกรอบ --</option>
            <option v-for="round in rounds" :key="round.id" :value="round.id">
              {{ round.title }}
            </option>
          </select>
        </div>

        <div>
          <label class="label" for="assessee_id">ผู้ถูกประเมิน</label>
          <select id="assessee_id" v-model="form.assessee_id" class="input" required>
            <option value="">-- เลือกผู้ถูกประเมิน --</option>
            <option v-for="user in users" :key="user.id" :value="user.id">
              {{ user.full_name }} ({{ roleLabel(user.role) }})
            </option>
          </select>
        </div>

        <div>
          <label class="label" for="evaluator_id">ผู้ประเมิน</label>
          <select id="evaluator_id" v-model="form.evaluator_id" class="input" required>
            <option value="">-- เลือกผู้ประเมิน --</option>
            <option v-for="user in users" :key="user.id" :value="user.id">
              {{ user.full_name }} ({{ roleLabel(user.role) }})
            </option>
          </select>
        </div>

        <div class="lg:col-span-3 flex justify-end">
          <button type="submit" class="btn-primary" :disabled="isCreating">
            {{ isCreating ? 'กำลังบันทึก...' : 'มอบหมายผู้ประเมิน' }}
          </button>
        </div>
      </form>
    </div>

    <div v-else class="alert-info">
      คุณสามารถตรวจสอบรายการมอบหมายได้ แต่การสร้างและลบการมอบหมายเป็นสิทธิ์ของ Admin และ HR
    </div>

    <div class="card">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <select v-model="filterRoundId" class="input sm:max-w-xs">
          <option value="">ทุกรอบประเมิน</option>
          <option v-for="round in rounds" :key="round.id" :value="round.id">
            {{ round.title }}
          </option>
        </select>

        <p class="text-sm text-slate-500">ทั้งหมด {{ filteredAssignments.length }} รายการ</p>
      </div>

      <Loading v-if="isLoading" />

      <div v-else class="overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>รอบประเมิน</th>
              <th>ผู้ถูกประเมิน</th>
              <th>ผู้ประเมิน</th>
              <th>สถานะ</th>
              <th class="text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="assignment in filteredAssignments" :key="assignment.id">
              <td class="text-slate-700">{{ assignment.round_title }}</td>
              <td class="font-medium text-slate-800">{{ assignment.assessee_name }}</td>
              <td class="text-slate-600">{{ assignment.evaluator_name }}</td>
              <td>
                <span class="badge" :class="assignmentStatusInfo(assignment.status).className">
                  {{ assignmentStatusInfo(assignment.status).label }}
                </span>
              </td>
              <td>
                <div class="flex justify-end">
                  <button
                    v-if="canManage"
                    type="button"
                    class="btn-danger btn-sm"
                    @click="openConfirm(assignment)"
                  >
                    ยกเลิกการมอบหมาย
                  </button>
                  <span v-else class="text-xs text-slate-400">ดูได้อย่างเดียว</span>
                </div>
              </td>
            </tr>
            <tr v-if="filteredAssignments.length === 0">
              <td colspan="5" class="empty-state">ไม่พบรายการมอบหมาย</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <ConfirmDialog
      :show="confirmOpen"
      title="ยกเลิกการมอบหมาย"
      :message="`แบบประเมินที่สร้างจากการมอบหมายนี้จะถูกลบด้วย ต้องการยกเลิกการมอบหมายให้ ${selectedAssignment?.assessee_name || ''} ใช่หรือไม่`"
      confirm-text="ยกเลิกการมอบหมาย"
      :is-loading="isDeleting"
      @cancel="confirmOpen = false"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import Loading from '../../components/Loading.vue'
import ConfirmDialog from '../../components/ConfirmDialog.vue'
import api, { getStoredUser } from '../../services/api'
import { assignmentStatusInfo, roleLabel } from '../../utils/format'

const route = useRoute()
const user = getStoredUser()

const rounds = ref([])
const users = ref([])
const assignments = ref([])

const form = ref({
  round_id: '',
  assessee_id: '',
  evaluator_id: '',
})

const filterRoundId = ref('')
const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const isCreating = ref(false)

const confirmOpen = ref(false)
const selectedAssignment = ref(null)
const isDeleting = ref(false)

const canManage = computed(() => ['admin', 'hr'].includes(user?.role))

const filteredAssignments = computed(() => {
  if (!filterRoundId.value) {
    return assignments.value
  }

  return assignments.value.filter(
    (item) => Number(item.round_id) === Number(filterRoundId.value)
  )
})

async function loadData() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const requests = [api.get('/rounds'), api.get('/assignments')]

    if (canManage.value) {
      requests.push(api.get('/users'))
    }

    const results = await Promise.all(requests)

    rounds.value = results[0].data.data.rounds || []
    assignments.value = results[1].data.data.assignments || []

    if (canManage.value) {
      users.value = results[2].data.data.users || []
    }
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลการมอบหมายไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

async function handleCreate() {
  message.value = ''
  errorMessage.value = ''

  if (Number(form.value.assessee_id) === Number(form.value.evaluator_id)) {
    errorMessage.value = 'ไม่สามารถให้ผู้ถูกประเมินเป็นผู้ประเมินตนเองได้'
    return
  }

  isCreating.value = true

  try {
    const res = await api.post('/assignments', {
      round_id: Number(form.value.round_id),
      assessee_id: Number(form.value.assessee_id),
      evaluator_id: Number(form.value.evaluator_id),
    })

    message.value = res.data.message || 'มอบหมายผู้ประเมินสำเร็จ'
    form.value = { round_id: '', assessee_id: '', evaluator_id: '' }
    await loadData()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'มอบหมายผู้ประเมินไม่สำเร็จ'
  } finally {
    isCreating.value = false
  }
}

function openConfirm(assignment) {
  selectedAssignment.value = assignment
  confirmOpen.value = true
}

async function handleDelete() {
  isDeleting.value = true
  message.value = ''
  errorMessage.value = ''

  try {
    await api.delete(`/assignments/${selectedAssignment.value.id}`)
    message.value = 'ยกเลิกการมอบหมายสำเร็จ'
    confirmOpen.value = false
    await loadData()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'ยกเลิกการมอบหมายไม่สำเร็จ'
    confirmOpen.value = false
  } finally {
    isDeleting.value = false
  }
}

onMounted(() => {
  if (route.query.saved === '1') {
    message.value = 'บันทึกข้อมูลสำเร็จ'
  }

  loadData()
})
</script>

<style scoped>
/* หน้ามอบหมายผู้ประเมิน */
</style>
