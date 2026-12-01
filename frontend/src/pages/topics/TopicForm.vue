<template>
  <div class="mx-auto max-w-4xl">
    <div class="mb-6">
      <RouterLink to="/topics" class="text-sm text-blue-700 hover:underline">
        ← กลับไปหน้าหัวข้อประเมิน
      </RouterLink>
      <h2 class="page-title mt-1">
        {{ isEdit ? 'แก้ไขหัวข้อและตัวชี้วัด' : 'เพิ่มหัวข้อประเมิน' }}
      </h2>
      <p class="page-subtitle">
        ตัวชี้วัดจะคำนวณคะแนนถ่วงน้ำหนักด้วย max_score และ weight ของ Backend
      </p>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <Loading v-if="isLoading" />

    <template v-else>
      <div class="card card-body">
        <form class="space-y-4" @submit.prevent="handleSaveTopic">
          <div>
            <label class="label" for="round_id">รอบประเมิน</label>
            <select
              id="round_id"
              v-model="topicForm.round_id"
              class="input"
              :disabled="isEdit"
              required
            >
              <option value="">-- เลือกรอบประเมิน --</option>
              <option v-for="round in rounds" :key="round.id" :value="round.id">
                {{ round.title }}
              </option>
            </select>
            <p v-if="isEdit" class="mt-1 text-xs text-slate-500">
              Backend ไม่อนุญาตให้ย้ายหัวข้อไปรอบอื่น
            </p>
          </div>

          <div>
            <label class="label" for="title">ชื่อหัวข้อ</label>
            <input
              id="title"
              v-model="topicForm.title"
              type="text"
              class="input"
              placeholder="เช่น ด้านผลการปฏิบัติงาน"
              required
            />
          </div>

          <div>
            <label class="label" for="description">คำอธิบาย</label>
            <textarea
              id="description"
              v-model="topicForm.description"
              class="input"
              rows="3"
              placeholder="รายละเอียดของหัวข้อประเมิน"
            ></textarea>
          </div>

          <div class="flex justify-end gap-2">
            <RouterLink to="/topics" class="btn-secondary">ยกเลิก</RouterLink>
            <button type="submit" class="btn-primary" :disabled="isSaving">
              {{ isSaving ? 'กำลังบันทึก...' : 'บันทึกหัวข้อ' }}
            </button>
          </div>
        </form>
      </div>

      <div v-if="isEdit" class="card mt-6">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 class="text-base font-semibold text-slate-800">ตัวชี้วัดในหัวข้อนี้</h3>
            <p class="text-xs text-slate-500">
              น้ำหนักรวมของหัวข้อนี้ {{ topicWeightTotal }} (ทั้งรอบต้องรวมเป็น 100)
            </p>
          </div>

          <span
            class="badge"
            :class="
              topicWeightTotal === 100
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-800'
            "
          >
            น้ำหนักรวม {{ topicWeightTotal }}
          </span>
        </div>

        <div class="card-body border-b border-slate-200">
          <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="handleSaveIndicator">
            <div class="sm:col-span-2">
              <label class="label" for="indicator_title">ชื่อตัวชี้วัด</label>
              <input
                id="indicator_title"
                v-model="indicatorForm.title"
                type="text"
                class="input"
                placeholder="เช่น ความรู้ในงานที่รับผิดชอบ"
                required
              />
            </div>

            <div class="sm:col-span-2">
              <label class="label" for="indicator_description">คำอธิบาย</label>
              <textarea
                id="indicator_description"
                v-model="indicatorForm.description"
                class="input"
                rows="2"
                placeholder="รายละเอียดของตัวชี้วัด"
              ></textarea>
            </div>

            <div>
              <label class="label" for="max_score">คะแนนเต็ม (max_score)</label>
              <input
                id="max_score"
                v-model.number="indicatorForm.max_score"
                type="number"
                class="input"
                min="0.01"
                step="0.5"
                required
              />
            </div>

            <div>
              <label class="label" for="weight">น้ำหนัก (weight)</label>
              <input
                id="weight"
                v-model.number="indicatorForm.weight"
                type="number"
                class="input"
                min="0"
                max="100"
                step="0.5"
                required
              />
            </div>

            <div class="flex justify-end gap-2 sm:col-span-2">
              <button
                v-if="indicatorForm.id"
                type="button"
                class="btn-secondary"
                @click="resetIndicatorForm"
              >
                ยกเลิกแก้ไข
              </button>
              <button type="submit" class="btn-primary" :disabled="isSavingIndicator">
                {{
                  isSavingIndicator
                    ? 'กำลังบันทึก...'
                    : indicatorForm.id
                      ? 'บันทึกการแก้ไข'
                      : 'เพิ่มตัวชี้วัด'
                }}
              </button>
            </div>
          </form>
        </div>

        <Loading v-if="isLoadingIndicators" />

        <div v-else class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>ตัวชี้วัด</th>
                <th>คะแนนเต็ม</th>
                <th>น้ำหนัก</th>
                <th class="text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="indicator in indicators" :key="indicator.id">
                <td>
                  <p class="font-medium text-slate-800">{{ indicator.title }}</p>
                  <p class="text-xs text-slate-500">
                    {{ indicator.description || 'ไม่มีคำอธิบาย' }}
                  </p>
                </td>
                <td class="text-slate-600">{{ formatScore(indicator.max_score) }}</td>
                <td class="text-slate-600">{{ formatScore(indicator.weight) }}</td>
                <td>
                  <div class="flex justify-end gap-2">
                    <button
                      type="button"
                      class="btn-secondary btn-sm"
                      @click="startEditIndicator(indicator)"
                    >
                      แก้ไข
                    </button>
                    <button
                      type="button"
                      class="btn-danger btn-sm"
                      @click="openConfirm(indicator)"
                    >
                      ลบ
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="indicators.length === 0">
                <td colspan="4" class="empty-state">ยังไม่มีตัวชี้วัดในหัวข้อนี้</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-else class="alert-info mt-6">
        เมื่อบันทึกหัวข้อแล้ว ระบบจะพาไปหน้าจัดการตัวชี้วัดของหัวข้อนี้ทันที
      </div>
    </template>

    <ConfirmDialog
      :show="confirmOpen"
      title="ลบตัวชี้วัด"
      :message="`คะแนนที่บันทึกไว้ในตัวชี้วัดนี้จะถูกลบด้วย ต้องการลบ ${selectedIndicator?.title || ''} ใช่หรือไม่`"
      confirm-text="ลบตัวชี้วัด"
      :is-loading="isDeleting"
      @cancel="confirmOpen = false"
      @confirm="handleDeleteIndicator"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Loading from '../../components/Loading.vue'
import ConfirmDialog from '../../components/ConfirmDialog.vue'
import api from '../../services/api'
import { formatScore } from '../../utils/format'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => Boolean(route.params.id))

const rounds = ref([])
const indicators = ref([])
const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const isLoadingIndicators = ref(false)
const isSaving = ref(false)
const isSavingIndicator = ref(false)

const topicForm = ref({
  round_id: route.query.round_id ? Number(route.query.round_id) : '',
  title: '',
  description: '',
})

const indicatorForm = ref({
  id: null,
  title: '',
  description: '',
  max_score: 5,
  weight: 0,
})

const confirmOpen = ref(false)
const selectedIndicator = ref(null)
const isDeleting = ref(false)

const topicWeightTotal = computed(() => {
  const total = indicators.value.reduce((sum, item) => sum + Number(item.weight), 0)
  return Number(total.toFixed(2))
})

async function loadRounds() {
  try {
    const res = await api.get('/rounds')
    rounds.value = res.data.data.rounds || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลรอบประเมินไม่สำเร็จ'
  }
}

async function loadTopic() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    // Backend ไม่มี GET /topics/:id จึงค้นหาจากรายการหัวข้อทั้งหมด
    const res = await api.get('/topics')
    const topics = res.data.data.topics || []
    const found = topics.find((item) => Number(item.id) === Number(route.params.id))

    if (!found) {
      errorMessage.value = 'ไม่พบหัวข้อประเมิน'
      return
    }

    topicForm.value = {
      round_id: found.round_id,
      title: found.title,
      description: found.description || '',
    }

    await loadIndicators()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลหัวข้อประเมินไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

async function loadIndicators() {
  isLoadingIndicators.value = true

  try {
    const res = await api.get('/indicators', {
      params: { topic_id: route.params.id },
    })
    indicators.value = res.data.data.indicators || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลตัวชี้วัดไม่สำเร็จ'
  } finally {
    isLoadingIndicators.value = false
  }
}

async function handleSaveTopic() {
  message.value = ''
  errorMessage.value = ''

  if (!topicForm.value.round_id) {
    errorMessage.value = 'กรุณาเลือกรอบประเมิน'
    return
  }

  if (!topicForm.value.title.trim()) {
    errorMessage.value = 'กรุณากรอกชื่อหัวข้อประเมิน'
    return
  }

  isSaving.value = true

  try {
    if (isEdit.value) {
      await api.put(`/topics/${route.params.id}`, {
        title: topicForm.value.title,
        description: topicForm.value.description,
      })

      message.value = 'บันทึกหัวข้อประเมินสำเร็จ'
    } else {
      const res = await api.post('/topics', {
        round_id: Number(topicForm.value.round_id),
        title: topicForm.value.title,
        description: topicForm.value.description,
      })

      message.value = 'สร้างหัวข้อประเมินสำเร็จ'
      router.replace({ name: 'topic-edit', params: { id: res.data.data.topic.id } })
    }
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'บันทึกหัวข้อประเมินไม่สำเร็จ'
  } finally {
    isSaving.value = false
  }
}

function resetIndicatorForm() {
  indicatorForm.value = {
    id: null,
    title: '',
    description: '',
    max_score: 5,
    weight: 0,
  }
}

function startEditIndicator(indicator) {
  indicatorForm.value = {
    id: indicator.id,
    title: indicator.title,
    description: indicator.description || '',
    max_score: Number(indicator.max_score),
    weight: Number(indicator.weight),
  }
}

async function handleSaveIndicator() {
  message.value = ''
  errorMessage.value = ''

  if (Number(indicatorForm.value.max_score) <= 0) {
    errorMessage.value = 'คะแนนเต็มต้องมากกว่า 0'
    return
  }

  if (Number(indicatorForm.value.weight) < 0 || Number(indicatorForm.value.weight) > 100) {
    errorMessage.value = 'น้ำหนักต้องอยู่ระหว่าง 0 ถึง 100'
    return
  }

  isSavingIndicator.value = true

  try {
    const body = {
      title: indicatorForm.value.title,
      description: indicatorForm.value.description,
      max_score: Number(indicatorForm.value.max_score),
      weight: Number(indicatorForm.value.weight),
    }

    if (indicatorForm.value.id) {
      await api.put(`/indicators/${indicatorForm.value.id}`, body)
      message.value = 'บันทึกการแก้ไขตัวชี้วัดสำเร็จ'
    } else {
      await api.post('/indicators', {
        topic_id: Number(route.params.id),
        ...body,
      })
      message.value = 'เพิ่มตัวชี้วัดสำเร็จ'
    }

    resetIndicatorForm()
    await loadIndicators()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'บันทึกตัวชี้วัดไม่สำเร็จ'
  } finally {
    isSavingIndicator.value = false
  }
}

function openConfirm(indicator) {
  selectedIndicator.value = indicator
  confirmOpen.value = true
}

async function handleDeleteIndicator() {
  isDeleting.value = true
  message.value = ''
  errorMessage.value = ''

  try {
    await api.delete(`/indicators/${selectedIndicator.value.id}`)
    message.value = 'ลบตัวชี้วัดสำเร็จ'
    confirmOpen.value = false

    if (indicatorForm.value.id === selectedIndicator.value.id) {
      resetIndicatorForm()
    }

    await loadIndicators()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'ลบตัวชี้วัดไม่สำเร็จ'
    confirmOpen.value = false
  } finally {
    isDeleting.value = false
  }
}

onMounted(async () => {
  await loadRounds()

  if (isEdit.value) {
    await loadTopic()
  }
})
</script>

<style scoped>
/* ฟอร์มหัวข้อและตัวชี้วัด */
</style>
