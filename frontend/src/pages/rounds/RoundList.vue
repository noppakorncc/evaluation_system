<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="page-title">รอบการประเมิน</h2>
        <p class="page-subtitle">สร้างและควบคุมการเปิด-ปิดรอบการประเมิน</p>
      </div>

      <RouterLink v-if="canManage" to="/rounds/create" class="btn-primary">
        สร้างรอบประเมิน
      </RouterLink>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <div class="card">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <input
          v-model="keyword"
          type="text"
          class="input sm:max-w-xs"
          placeholder="ค้นหาชื่อรอบประเมิน"
        />
        <p class="text-sm text-slate-500">ทั้งหมด {{ filteredRounds.length }} รอบ</p>
      </div>

      <Loading v-if="isLoading" />

      <div v-else class="overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>รอบประเมิน</th>
              <th>วันเริ่มต้น</th>
              <th>วันสิ้นสุด</th>
              <th>สถานะ</th>
              <th class="text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="round in filteredRounds" :key="round.id">
              <td class="font-medium text-slate-800">
                <RouterLink
                  :to="`/rounds/${round.id}`"
                  class="hover:text-blue-700 hover:underline"
                >
                  {{ round.title }}
                </RouterLink>
              </td>
              <td class="text-slate-600">{{ formatDate(round.start_date) }}</td>
              <td class="text-slate-600">{{ formatDate(round.end_date) }}</td>
              <td>
                <span class="badge" :class="roundStatusInfo(round).className">
                  {{ roundStatusInfo(round).label }}
                </span>
              </td>
              <td>
                <div class="flex flex-wrap justify-end gap-2">
                  <RouterLink :to="`/rounds/${round.id}`" class="btn-secondary btn-sm">
                    รายละเอียด
                  </RouterLink>

                  <template v-if="canManage">
                    <RouterLink :to="`/rounds/${round.id}/edit`" class="btn-secondary btn-sm">
                      แก้ไข
                    </RouterLink>

                    <button
                      type="button"
                      class="btn-sm"
                      :class="Number(round.is_open) === 1 ? 'btn-secondary' : 'btn-primary'"
                      :disabled="changingId === round.id"
                      @click="handleToggle(round)"
                    >
                      {{
                        changingId === round.id
                          ? 'กำลังบันทึก...'
                          : Number(round.is_open) === 1
                            ? 'ปิดรอบ'
                            : 'เปิดรอบ'
                      }}
                    </button>

                    <button
                      type="button"
                      class="btn-danger btn-sm"
                      @click="openConfirm(round)"
                    >
                      ลบ
                    </button>
                  </template>
                </div>
              </td>
            </tr>
            <tr v-if="filteredRounds.length === 0">
              <td colspan="5" class="empty-state">ยังไม่มีรอบการประเมิน</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <ConfirmDialog
      :show="confirmOpen"
      title="ลบรอบประเมิน"
      :message="`การลบรอบจะลบหัวข้อ ตัวชี้วัด และแบบประเมินในรอบนี้ทั้งหมด ต้องการลบ ${selectedRound?.title || ''} ใช่หรือไม่`"
      confirm-text="ลบรอบประเมิน"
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
import { formatDate, roundStatusInfo } from '../../utils/format'

const route = useRoute()
const user = getStoredUser()

const rounds = ref([])
const keyword = ref('')
const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const changingId = ref(null)

const confirmOpen = ref(false)
const selectedRound = ref(null)
const isDeleting = ref(false)

const canManage = computed(() => ['admin', 'hr'].includes(user?.role))

const filteredRounds = computed(() => {
  const search = keyword.value.trim().toLowerCase()

  if (!search) {
    return rounds.value
  }

  return rounds.value.filter((round) => round.title.toLowerCase().includes(search))
})

async function loadRounds() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const res = await api.get('/rounds')
    rounds.value = res.data.data.rounds || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลรอบประเมินไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

// PATCH /api/rounds/:id/open รับ is_open เป็น 0 หรือ 1
async function handleToggle(round) {
  changingId.value = round.id
  message.value = ''
  errorMessage.value = ''

  const nextValue = Number(round.is_open) === 1 ? 0 : 1

  try {
    const res = await api.patch(`/rounds/${round.id}/open`, { is_open: nextValue })
    message.value = res.data.message || 'บันทึกสถานะรอบประเมินสำเร็จ'
    await loadRounds()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'เปลี่ยนสถานะรอบประเมินไม่สำเร็จ'
  } finally {
    changingId.value = null
  }
}

function openConfirm(round) {
  selectedRound.value = round
  confirmOpen.value = true
}

async function handleDelete() {
  isDeleting.value = true
  message.value = ''
  errorMessage.value = ''

  try {
    await api.delete(`/rounds/${selectedRound.value.id}`)
    message.value = 'ลบรอบประเมินสำเร็จ'
    confirmOpen.value = false
    await loadRounds()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'ลบรอบประเมินไม่สำเร็จ'
    confirmOpen.value = false
  } finally {
    isDeleting.value = false
  }
}

onMounted(() => {
  if (route.query.saved === '1') {
    message.value = 'บันทึกรอบประเมินสำเร็จ'
  }

  loadRounds()
})
</script>

<style scoped>
/* หน้ารายการรอบประเมิน */
</style>
