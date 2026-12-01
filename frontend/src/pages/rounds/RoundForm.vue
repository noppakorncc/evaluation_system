<template>
  <div class="mx-auto max-w-2xl">
    <div class="mb-6">
      <h2 class="page-title">{{ isEdit ? 'แก้ไขรอบประเมิน' : 'สร้างรอบประเมิน' }}</h2>
      <p class="page-subtitle">
        กำหนดชื่อและช่วงวันที่ของรอบ ระบบจะใช้ตรวจสอบตอนเปิดรอบประเมิน
      </p>
    </div>

    <p v-if="message" class="alert-error">{{ message }}</p>

    <Loading v-if="isLoading" />

    <div v-else class="card card-body">
      <form class="space-y-4" @submit.prevent="handleSubmit">
        <div>
          <label class="label" for="title">ชื่อรอบประเมิน</label>
          <input
            id="title"
            v-model="title"
            type="text"
            class="input"
            placeholder="เช่น รอบประเมินประจำปี 2569"
            required
          />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="start_date">วันเริ่มต้น</label>
            <input
              id="start_date"
              v-model="start_date"
              type="date"
              class="input"
              required
            />
          </div>

          <div>
            <label class="label" for="end_date">วันสิ้นสุด</label>
            <input
              id="end_date"
              v-model="end_date"
              type="date"
              class="input"
              required
            />
          </div>
        </div>

        <p class="alert-info">
          การเปิดรอบประเมินต้องมีตัวชี้วัดอย่างน้อย 1 ตัว และน้ำหนักรวมของตัวชี้วัดทั้งรอบต้องเท่ากับ 100
        </p>

        <div class="flex justify-end gap-2 pt-2">
          <RouterLink to="/rounds" class="btn-secondary">ยกเลิก</RouterLink>
          <button type="submit" class="btn-primary" :disabled="isSaving">
            {{ isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Loading from '../../components/Loading.vue'
import api from '../../services/api'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => Boolean(route.params.id))

const title = ref('')
const start_date = ref('')
const end_date = ref('')
const message = ref('')
const isLoading = ref(false)
const isSaving = ref(false)

async function loadRound() {
  isLoading.value = true

  try {
    const res = await api.get(`/rounds/${route.params.id}`)
    const round = res.data.data.round

    title.value = round.title
    start_date.value = round.start_date
    end_date.value = round.end_date
  } catch (err) {
    message.value = err.response?.data?.message || 'โหลดข้อมูลรอบประเมินไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

async function handleSubmit() {
  message.value = ''

  if (start_date.value > end_date.value) {
    message.value = 'วันเริ่มต้นต้องไม่มากกว่าวันสิ้นสุด'
    return
  }

  isSaving.value = true

  try {
    const body = {
      title: title.value,
      start_date: start_date.value,
      end_date: end_date.value,
    }

    if (isEdit.value) {
      await api.put(`/rounds/${route.params.id}`, body)
    } else {
      await api.post('/rounds', body)
    }

    router.push({ name: 'rounds', query: { saved: '1' } })
  } catch (err) {
    message.value = err.response?.data?.message || 'บันทึกข้อมูลไม่สำเร็จ'
  } finally {
    isSaving.value = false
  }
}

onMounted(() => {
  if (isEdit.value) {
    loadRound()
  }
})
</script>

<style scoped>
/* ฟอร์มรอบประเมิน */
</style>
