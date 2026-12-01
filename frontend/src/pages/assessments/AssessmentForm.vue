<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <RouterLink to="/assessments" class="text-sm text-blue-700 hover:underline">
          ← กลับไปหน้าแบบประเมิน
        </RouterLink>
        <h2 class="page-title mt-1">
          {{ isSelf ? 'แบบประเมินตนเอง' : 'ให้คะแนนการประเมิน' }}
        </h2>
        <p class="page-subtitle">
          ให้คะแนนครบทุกตัวชี้วัด แล้วบันทึกฉบับร่างหรือส่งผลการประเมิน
        </p>
      </div>

      <div v-if="assessment" class="flex items-center gap-2">
        <span class="badge" :class="assessmentStatusInfo(assessment.status).className">
          {{ assessmentStatusInfo(assessment.status).label }}
        </span>
        <RouterLink :to="`/assessments/${assessment.id}`" class="btn-secondary btn-sm">
          ดูรายละเอียด
        </RouterLink>
      </div>
    </div>

    <p v-if="message" class="alert-success">{{ message }}</p>
    <p v-if="errorMessage" class="alert-error">{{ errorMessage }}</p>

    <Loading v-if="isLoading" />

    <template v-else-if="assessment">
      <div v-if="!canEdit" class="alert-info">
        แบบประเมินนี้ถูกส่งแล้ว จึงไม่สามารถแก้ไขได้ตามเงื่อนไขของ Backend
      </div>

      <div v-else-if="assessment.status === 'returned'" class="alert-warning">
        แบบประเมินนี้ถูกส่งกลับให้แก้ไข กรุณาตรวจสอบความคิดเห็นของผู้อนุมัติและส่งอีกครั้ง
      </div>

      <div class="card">
        <div class="border-b border-slate-200 px-5 py-4">
          <h3 class="text-base font-semibold text-slate-800">รายการตัวชี้วัด</h3>
          <p class="text-xs text-slate-500">
            คะแนนต้องอยู่ระหว่าง 0 ถึงคะแนนเต็มของแต่ละตัวชี้วัด
          </p>
        </div>

        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th class="min-w-[260px]">หัวข้อ / ตัวชี้วัด</th>
                <th>คะแนนเต็ม</th>
                <th>น้ำหนัก</th>
                <th class="min-w-[120px]">คะแนน</th>
                <th class="min-w-[220px]">ความคิดเห็น</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in scoreRows" :key="row.indicator_id">
                <td>
                  <p class="text-xs text-slate-500">{{ row.topic_title }}</p>
                  <p class="font-medium text-slate-800">{{ row.title }}</p>
                </td>
                <td class="text-slate-600">{{ formatScore(row.max_score) }}</td>
                <td class="text-slate-600">{{ formatScore(row.weight) }}</td>
                <td>
                  <input
                    v-model.number="row.score"
                    type="number"
                    class="input w-24"
                    min="0"
                    :max="row.max_score"
                    step="0.5"
                    :disabled="!canEdit"
                    placeholder="0"
                  />
                </td>
                <td>
                  <input
                    v-model="row.comment"
                    type="text"
                    class="input"
                    placeholder="ระบุความคิดเห็น (ถ้ามี)"
                    :disabled="!canEdit"
                  />
                </td>
              </tr>
              <tr v-if="scoreRows.length === 0">
                <td colspan="5" class="empty-state">
                  ยังไม่มีตัวชี้วัดในรอบประเมินนี้ กรุณาติดต่อเจ้าหน้าที่
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="isSelf" class="card card-body mt-4">
        <label class="label" for="comment">ความคิดเห็นภาพรวม</label>
        <textarea
          id="comment"
          v-model="comment"
          class="input"
          rows="3"
          placeholder="สรุปผลการปฏิบัติงานของตนเอง"
          :disabled="!canEdit"
        ></textarea>
      </div>

      <div class="card mt-6">
        <div class="border-b border-slate-200 px-5 py-4">
          <h3 class="text-base font-semibold text-slate-800">หลักฐานประกอบ</h3>
          <p class="text-xs text-slate-500">
            รองรับไฟล์ PDF, JPG, JPEG, PNG ขนาดไม่เกิน 5 MB
          </p>
        </div>

        <div class="card-body">
          <div class="flex flex-wrap items-end gap-3">
            <div class="w-full sm:w-80">
              <label class="label" for="evidence">เลือกไฟล์หลักฐาน</label>
              <input
                id="evidence"
                ref="fileInput"
                type="file"
                class="input"
                accept=".pdf,.jpg,.jpeg,.png"
                :disabled="!canEdit || isUploading"
                @change="handleFileChange"
              />
            </div>

            <button
              type="button"
              class="btn-secondary"
              :disabled="!selectedFile || isUploading || !canEdit"
              @click="handleUpload"
            >
              {{ isUploading ? 'กำลังอัปโหลด...' : 'อัปโหลดหลักฐาน' }}
            </button>
          </div>

          <p v-if="uploadMessage" class="mt-3 text-sm text-emerald-700">{{ uploadMessage }}</p>
          <p v-if="uploadError" class="mt-3 text-sm text-rose-700">{{ uploadError }}</p>

          <div v-if="uploadedFiles.length > 0" class="mt-4 space-y-2">
            <div
              v-for="file in uploadedFiles"
              :key="file.id"
              class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm"
            >
              <span class="text-slate-700">{{ file.file_name }}</span>
              <button
                type="button"
                class="text-sm font-medium text-blue-700 hover:underline"
                @click="handleDownload(file)"
              >
                ดาวน์โหลด
              </button>
            </div>
          </div>

          <p class="mt-3 text-xs text-slate-500">
            Backend ยังไม่มี API แสดงรายการไฟล์ของแบบประเมิน จึงแสดงเฉพาะไฟล์ที่อัปโหลดในหน้านี้
          </p>
        </div>
      </div>

      <div v-if="canEdit" class="mt-6 flex flex-wrap justify-end gap-2">
        <RouterLink to="/assessments" class="btn-secondary">ย้อนกลับ</RouterLink>

        <button
          type="button"
          class="btn-secondary"
          :disabled="isSaving || isSubmitting || scoreRows.length === 0"
          @click="handleSaveDraft"
        >
          {{ isSaving ? 'กำลังบันทึก...' : 'บันทึกฉบับร่าง' }}
        </button>

        <button
          type="button"
          class="btn-primary"
          :disabled="isSaving || isSubmitting || scoreRows.length === 0"
          @click="confirmSubmitOpen = true"
        >
          {{ isSubmitting ? 'กำลังส่ง...' : 'ส่งผลการประเมิน' }}
        </button>
      </div>

      <ConfirmDialog
        :show="confirmSubmitOpen"
        title="ส่งผลการประเมิน"
        message="เมื่อส่งแล้วจะไม่สามารถแก้ไขได้ จนกว่าผู้อนุมัติจะส่งกลับให้แก้ไข ต้องการส่งผลการประเมินหรือไม่"
        confirm-text="ยืนยันการส่ง"
        :danger="false"
        :is-loading="isSubmitting"
        @cancel="confirmSubmitOpen = false"
        @confirm="handleSubmit"
      />
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import Loading from '../../components/Loading.vue'
import ConfirmDialog from '../../components/ConfirmDialog.vue'
import api, { getToken } from '../../services/api'
import { assessmentStatusInfo, formatScore } from '../../utils/format'

const route = useRoute()
const router = useRouter()

// route meta บอกว่าเป็นแบบประเมินตนเองหรือแบบประเมินของผู้ประเมิน
const isSelf = computed(() => route.meta.assessmentType === 'self')

const assessment = ref(null)
const scoreRows = ref([])
const comment = ref('')

const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const isSaving = ref(false)
const isSubmitting = ref(false)
const confirmSubmitOpen = ref(false)

const fileInput = ref(null)
const selectedFile = ref(null)
const uploadedFiles = ref([])
const isUploading = ref(false)
const uploadMessage = ref('')
const uploadError = ref('')

const canEdit = computed(() => {
  if (!assessment.value) {
    return false
  }

  return assessment.value.status === 'draft' || assessment.value.status === 'returned'
})

async function loadAssessment(showSpinner = true) {
  if (showSpinner) {
    isLoading.value = true
  }

  errorMessage.value = ''

  try {
    const endpoint = isSelf.value
      ? `/assessments/self/${route.params.id}`
      : `/assessments/${route.params.id}`

    const res = await api.get(endpoint)
    const data = res.data.data

    assessment.value = data.assessment

    // ป้องกันการเปิดฟอร์มผิดประเภท (ตนเอง / ผู้ประเมิน)
    if (isSelf.value && data.assessment.type !== 'self') {
      router.replace({ name: 'assessment-form', params: { id: route.params.id } })
      return
    }

    if (!isSelf.value && data.assessment.type === 'self') {
      router.replace({ name: 'assessment-self-form', params: { id: route.params.id } })
      return
    }

    comment.value = data.assessment.comment || ''

    const scoreMap = {}
    ;(data.scores || []).forEach((item) => {
      scoreMap[item.indicator_id] = item
    })

    scoreRows.value = (data.indicators || []).map((indicator) => {
      const saved = scoreMap[indicator.id]

      return {
        indicator_id: indicator.id,
        title: indicator.title,
        topic_title: indicator.topic_title,
        max_score: Number(indicator.max_score),
        weight: Number(indicator.weight),
        score: saved ? Number(saved.score) : '',
        comment: saved?.comment || '',
      }
    })
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดแบบประเมินไม่สำเร็จ'
  } finally {
    if (showSpinner) {
      isLoading.value = false
    }
  }
}

// ตรวจสอบคะแนนเบื้องต้นก่อนส่ง API
function validateScores(requireAll) {
  for (const row of scoreRows.value) {
    const isEmpty = row.score === '' || row.score === null

    if (isEmpty) {
      if (requireAll) {
        return `กรุณาให้คะแนน "${row.title}" ให้ครบก่อนส่ง`
      }

      continue
    }

    const value = Number(row.score)

    if (Number.isNaN(value)) {
      return `คะแนนของ "${row.title}" ต้องเป็นตัวเลข`
    }

    if (value < 0 || value > row.max_score) {
      return `คะแนนของ "${row.title}" ต้องอยู่ระหว่าง 0 ถึง ${row.max_score}`
    }
  }

  return ''
}

function buildPayload() {
  return scoreRows.value
    .filter((row) => row.score !== '' && row.score !== null)
    .map((row) => ({
      indicator_id: row.indicator_id,
      score: Number(row.score),
      comment: row.comment || null,
    }))
}

async function saveScores() {
  const payloadScores = buildPayload()

  if (isSelf.value) {
    // PUT /api/assessments/self/:id รับ scores ทั้งชุด
    await api.put(`/assessments/self/${assessment.value.id}`, {
      comment: comment.value,
      scores: payloadScores,
    })

    return
  }

  // แบบประเมินของผู้ประเมินบันทึกทีละตัวชี้วัดตาม API ที่มีอยู่
  for (const item of payloadScores) {
    await api.put(`/assessments/${assessment.value.id}/score`, item)
  }
}

async function handleSaveDraft() {
  const validation = validateScores(false)

  if (validation) {
    errorMessage.value = validation
    return
  }

  isSaving.value = true
  message.value = ''
  errorMessage.value = ''

  try {
    await saveScores()
    message.value = 'บันทึกฉบับร่างสำเร็จ'
    await loadAssessment(false)
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'บันทึกแบบประเมินไม่สำเร็จ'
  } finally {
    isSaving.value = false
  }
}

async function handleSubmit() {
  const validation = validateScores(true)
  confirmSubmitOpen.value = false

  if (validation) {
    errorMessage.value = validation
    return
  }

  isSubmitting.value = true
  message.value = ''
  errorMessage.value = ''

  try {
    await saveScores()
    await api.post(`/assessments/${assessment.value.id}/submit`)
    router.push({ name: 'assessment-detail', params: { id: assessment.value.id } })
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'ส่งแบบประเมินไม่สำเร็จ'
  } finally {
    isSubmitting.value = false
  }
}

function handleFileChange(event) {
  uploadMessage.value = ''
  uploadError.value = ''

  const file = event.target.files?.[0] || null
  selectedFile.value = file

  if (!file) {
    return
  }

  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png']

  if (!allowedTypes.includes(file.type)) {
    uploadError.value = 'รองรับเฉพาะไฟล์ PDF, JPG, JPEG, PNG'
    selectedFile.value = null
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    uploadError.value = 'ไฟล์มีขนาดเกิน 5 MB'
    selectedFile.value = null
  }
}

async function handleUpload() {
  if (!selectedFile.value || !assessment.value) {
    return
  }

  isUploading.value = true
  uploadMessage.value = ''
  uploadError.value = ''

  try {
    const formData = new FormData()
    formData.append('file', selectedFile.value)
    formData.append('assessment_id', assessment.value.id)

    // ใช้ Axios โดยตรงเพื่อไม่ให้ Content-Type ติดเป็น application/json
    const res = await axios.post(`${api.defaults.baseURL}/upload`, formData, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })

    uploadedFiles.value.push({
      id: res.data.data.file_id,
      file_name: res.data.data.file_name,
    })

    uploadMessage.value = 'อัปโหลดหลักฐานสำเร็จ'
    selectedFile.value = null

    if (fileInput.value) {
      fileInput.value.value = ''
    }
  } catch (err) {
    uploadError.value = err.response?.data?.message || 'อัปโหลดไฟล์ไม่สำเร็จ'
  } finally {
    isUploading.value = false
  }
}

// ไฟล์ต้องส่ง Token ไปด้วย จึงดาวน์โหลดผ่าน Axios เป็น blob
async function handleDownload(file) {
  try {
    const res = await api.get(`/upload/${file.id}`, { responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([res.data]))
    const link = document.createElement('a')

    link.href = url
    link.download = file.file_name
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  } catch (err) {
    uploadError.value = err.response?.data?.message || 'ดาวน์โหลดไฟล์ไม่สำเร็จ'
  }
}

onMounted(() => {
  loadAssessment()
})
</script>

<style scoped>
/* ฟอร์มให้คะแนนและแนบหลักฐาน */
</style>
