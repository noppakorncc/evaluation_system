<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="page-title">หัวข้อและตัวชี้วัด</h2>
        <p class="page-subtitle">
          หัวข้อและตัวชี้วัดใช้ร่วมกันทุกแบบประเมินในรอบเดียวกัน
        </p>
      </div>

      <RouterLink
        :to="{ path: '/topics/create', query: roundId ? { round_id: roundId } : {} }"
        class="btn-primary"
      >
        เพิ่มหัวข้อประเมิน
      </RouterLink>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <div class="card">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <select v-model="roundId" class="input sm:max-w-xs" @change="loadTopics">
          <option value="">ทุกรอบประเมิน</option>
          <option v-for="round in rounds" :key="round.id" :value="round.id">
            {{ round.title }}
          </option>
        </select>

        <p class="text-sm text-slate-500">ทั้งหมด {{ topics.length }} หัวข้อ</p>
      </div>

      <Loading v-if="isLoading" />

      <div v-else class="overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>หัวข้อประเมิน</th>
              <th>รอบประเมิน</th>
              <th>ตัวชี้วัด</th>
              <th>น้ำหนักรวม</th>
              <th class="text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="topic in topics" :key="topic.id">
              <td>
                <p class="font-medium text-slate-800">{{ topic.title }}</p>
                <p class="text-xs text-slate-500">{{ topic.description || 'ไม่มีคำอธิบาย' }}</p>
              </td>
              <td class="text-slate-600">{{ roundTitle(topic.round_id) }}</td>
              <td class="text-slate-600">{{ indicatorCount(topic.id) }} ตัว</td>
              <td>
                <span
                  class="badge"
                  :class="
                    topicWeight(topic.id) === 100
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  "
                >
                  {{ topicWeight(topic.id) }}
                </span>
              </td>
              <td>
                <div class="flex justify-end gap-2">
                  <RouterLink
                    :to="`/topics/${topic.id}/edit`"
                    class="btn-secondary btn-sm"
                  >
                    แก้ไข / ตัวชี้วัด
                  </RouterLink>
                  <button
                    type="button"
                    class="btn-danger btn-sm"
                    @click="openConfirm(topic)"
                  >
                    ลบ
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="topics.length === 0">
              <td colspan="5" class="empty-state">ไม่พบหัวข้อประเมิน</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <ConfirmDialog
      :show="confirmOpen"
      title="ลบหัวข้อประเมิน"
      :message="`การลบหัวข้อจะลบตัวชี้วัดและคะแนนที่เกี่ยวข้องทั้งหมด ต้องการลบ ${selectedTopic?.title || ''} ใช่หรือไม่`"
      confirm-text="ลบหัวข้อ"
      :is-loading="isDeleting"
      @cancel="confirmOpen = false"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import Loading from '../../components/Loading.vue'
import ConfirmDialog from '../../components/ConfirmDialog.vue'
import api from '../../services/api'

const route = useRoute()

const rounds = ref([])
const topics = ref([])
const indicators = ref([])
const roundId = ref('')
const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)

const confirmOpen = ref(false)
const selectedTopic = ref(null)
const isDeleting = ref(false)

function roundTitle(id) {
  const found = rounds.value.find((round) => Number(round.id) === Number(id))
  return found ? found.title : '-'
}

function indicatorCount(topicId) {
  return indicators.value.filter((item) => Number(item.topic_id) === Number(topicId)).length
}

function topicWeight(topicId) {
  const total = indicators.value
    .filter((item) => Number(item.topic_id) === Number(topicId))
    .reduce((sum, item) => sum + Number(item.weight), 0)

  return Number(total.toFixed(2))
}

async function loadRounds() {
  try {
    const res = await api.get('/rounds')
    rounds.value = res.data.data.rounds || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลรอบประเมินไม่สำเร็จ'
  }
}

async function loadTopics() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const params = roundId.value ? { round_id: roundId.value } : {}
    const [topicsRes, indicatorsRes] = await Promise.all([
      api.get('/topics', { params }),
      api.get('/indicators'),
    ])

    topics.value = topicsRes.data.data.topics || []
    indicators.value = indicatorsRes.data.data.indicators || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลหัวข้อประเมินไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

function openConfirm(topic) {
  selectedTopic.value = topic
  confirmOpen.value = true
}

async function handleDelete() {
  isDeleting.value = true
  message.value = ''
  errorMessage.value = ''

  try {
    await api.delete(`/topics/${selectedTopic.value.id}`)
    message.value = 'ลบหัวข้อประเมินสำเร็จ'
    confirmOpen.value = false
    await loadTopics()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'ลบหัวข้อประเมินไม่สำเร็จ'
    confirmOpen.value = false
  } finally {
    isDeleting.value = false
  }
}

onMounted(async () => {
  if (route.query.saved === '1') {
    message.value = 'บันทึกข้อมูลสำเร็จ'
  }

  if (route.query.round_id) {
    roundId.value = Number(route.query.round_id)
  }

  await loadRounds()
  await loadTopics()
})
</script>

<style scoped>
/* หน้ารายการหัวข้อประเมิน */
</style>
