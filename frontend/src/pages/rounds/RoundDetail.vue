<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <RouterLink to="/rounds" class="text-sm text-blue-700 hover:underline">
          ← กลับไปหน้ารอบการประเมิน
        </RouterLink>
        <h2 class="page-title mt-1">{{ round?.title || 'รายละเอียดรอบประเมิน' }}</h2>
        <p class="page-subtitle">
          {{ formatDate(round?.start_date) }} - {{ formatDate(round?.end_date) }}
        </p>
      </div>

      <div v-if="canManage && round" class="flex flex-wrap gap-2">
        <RouterLink
          :to="{ path: '/topics/create', query: { round_id: round.id } }"
          class="btn-secondary"
        >
          เพิ่มหัวข้อ
        </RouterLink>
        <button
          type="button"
          class="btn-sm"
          :class="Number(round.is_open) === 1 ? 'btn-secondary' : 'btn-primary'"
          :disabled="isChanging"
          @click="handleToggle"
        >
          {{
            isChanging
              ? 'กำลังบันทึก...'
              : Number(round.is_open) === 1
                ? 'ปิดรอบประเมิน'
                : 'เปิดรอบประเมิน'
          }}
        </button>
      </div>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <Loading v-if="isLoading" />

    <template v-else>
      <div class="grid gap-4 sm:grid-cols-3">
        <div class="card card-body">
          <p class="text-sm text-slate-500">สถานะรอบประเมิน</p>
          <span class="badge mt-2" :class="roundStatusInfo(round).className">
            {{ roundStatusInfo(round).label }}
          </span>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">จำนวนหัวข้อ</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ topics.length }}</p>
        </div>

        <div class="card card-body">
          <p class="text-sm text-slate-500">น้ำหนักรวมทั้งรอบ</p>
          <p
            class="mt-2 text-2xl font-semibold"
            :class="weightTotal === 100 ? 'text-emerald-600' : 'text-rose-600'"
          >
            {{ weightTotal }}
          </p>
          <p class="mt-1 text-xs text-slate-500">ต้องเท่ากับ 100 เพื่อเปิดรอบ</p>
        </div>
      </div>

      <div v-if="indicators.length > 0 && weightTotal !== 100" class="alert-warning mt-4">
        น้ำหนักตัวชี้วัดรวมกันเท่ากับ {{ weightTotal }} ระบบจะไม่อนุญาตให้เปิดรอบประเมิน
        จนกว่าน้ำหนักรวมจะเป็น 100
      </div>

      <div class="mt-6 space-y-4">
        <div v-for="topic in topics" :key="topic.id" class="card">
          <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h3 class="text-base font-semibold text-slate-800">{{ topic.title }}</h3>
              <p class="mt-1 text-sm text-slate-500">
                {{ topic.description || 'ไม่มีคำอธิบาย' }}
              </p>
            </div>

            <div class="flex items-center gap-2">
              <span class="badge bg-slate-100 text-slate-600">
                น้ำหนัก {{ topicWeight(topic.id) }}
              </span>
              <RouterLink
                v-if="canManage"
                :to="`/topics/${topic.id}/edit`"
                class="btn-secondary btn-sm"
              >
                จัดการตัวชี้วัด
              </RouterLink>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ตัวชี้วัด</th>
                  <th>คะแนนเต็ม</th>
                  <th>น้ำหนัก</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="indicator in indicatorsByTopic(topic.id)" :key="indicator.id">
                  <td>
                    <p class="font-medium text-slate-800">{{ indicator.title }}</p>
                    <p class="text-xs text-slate-500">
                      {{ indicator.description || 'ไม่มีคำอธิบาย' }}
                    </p>
                  </td>
                  <td class="text-slate-600">{{ formatScore(indicator.max_score) }}</td>
                  <td class="text-slate-600">{{ formatScore(indicator.weight) }}</td>
                </tr>
                <tr v-if="indicatorsByTopic(topic.id).length === 0">
                  <td colspan="3" class="empty-state">
                    ยังไม่มีตัวชี้วัดในหัวข้อนี้
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="topics.length === 0" class="card empty-state">
          ยังไม่มีหัวข้อประเมินในรอบนี้
          <span v-if="canManage"> เริ่มต้นด้วยการกดปุ่ม "เพิ่มหัวข้อ"</span>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import Loading from '../../components/Loading.vue'
import api, { getStoredUser } from '../../services/api'
import { formatDate, formatScore, roundStatusInfo } from '../../utils/format'

const route = useRoute()
const user = getStoredUser()

const round = ref(null)
const topics = ref([])
const indicators = ref([])
const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const isChanging = ref(false)

const canManage = computed(() => ['admin', 'hr'].includes(user?.role))

const weightTotal = computed(() => {
  const total = indicators.value.reduce((sum, item) => sum + Number(item.weight), 0)
  return Number(total.toFixed(2))
})

function indicatorsByTopic(topicId) {
  return indicators.value.filter((item) => Number(item.topic_id) === Number(topicId))
}

function topicWeight(topicId) {
  const total = indicatorsByTopic(topicId).reduce((sum, item) => sum + Number(item.weight), 0)
  return Number(total.toFixed(2))
}

async function loadDetail() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const [roundRes, topicsRes, indicatorsRes] = await Promise.all([
      api.get(`/rounds/${route.params.id}`),
      api.get('/topics', { params: { round_id: route.params.id } }),
      api.get('/indicators'),
    ])

    round.value = roundRes.data.data.round
    topics.value = topicsRes.data.data.topics || []

    const topicIds = topics.value.map((topic) => topic.id)
    indicators.value = (indicatorsRes.data.data.indicators || []).filter((indicator) =>
      topicIds.includes(indicator.topic_id)
    )
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดรายละเอียดรอบประเมินไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

async function handleToggle() {
  isChanging.value = true
  message.value = ''
  errorMessage.value = ''

  const nextValue = Number(round.value.is_open) === 1 ? 0 : 1

  try {
    const res = await api.patch(`/rounds/${round.value.id}/open`, { is_open: nextValue })
    message.value = res.data.message || 'บันทึกสถานะรอบประเมินสำเร็จ'
    await loadDetail()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'เปลี่ยนสถานะรอบประเมินไม่สำเร็จ'
  } finally {
    isChanging.value = false
  }
}

onMounted(loadDetail)
</script>

<style scoped>
/* หน้ารายละเอียดรอบประเมิน */
</style>
