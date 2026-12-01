<template>
  <div class="mx-auto max-w-2xl">
    <div class="mb-6">
      <h2 class="page-title">{{ isEdit ? 'แก้ไขข้อมูลบุคลากร' : 'เพิ่มบุคลากร' }}</h2>
      <p class="page-subtitle">
        ข้อมูลจะถูกบันทึกผ่าน API /api/users (เฉพาะผู้ดูแลระบบ)
      </p>
    </div>

    <p v-if="message" class="alert-error">{{ message }}</p>

    <Loading v-if="isLoading" />

    <div v-else class="card card-body">
      <form class="space-y-4" @submit.prevent="handleSubmit">
        <div>
          <label class="label" for="full_name">ชื่อ-นามสกุล</label>
          <input
            id="full_name"
            v-model="form.full_name"
            type="text"
            class="input"
            placeholder="เช่น สมชาย ใจดี"
            required
          />
        </div>

        <div>
          <label class="label" for="email">อีเมล</label>
          <input
            id="email"
            v-model="form.email"
            type="email"
            class="input"
            placeholder="example@mail.com"
            :disabled="isEdit"
            required
          />
          <p v-if="isEdit" class="mt-1 text-xs text-slate-500">
            Backend ไม่อนุญาตให้เปลี่ยนอีเมลหลังสร้างบัญชี
          </p>
        </div>

        <div>
          <label class="label" for="department">แผนก / ฝ่าย</label>
          <input
            id="department"
            v-model="form.department"
            type="text"
            class="input"
            placeholder="เช่น ฝ่ายวิชาการ"
            required
          />
        </div>

        <div>
          <label class="label" for="role">สิทธิ์การใช้งาน</label>
          <select id="role" v-model="form.role" class="input" required>
            <option v-for="option in ROLE_OPTIONS" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </div>

        <div v-if="!isEdit">
          <label class="label" for="password">รหัสผ่านเริ่มต้น</label>
          <input
            id="password"
            v-model="form.password"
            type="password"
            class="input"
            placeholder="กำหนดรหัสผ่านให้บุคลากร"
            autocomplete="new-password"
            minlength="6"
            required
          />
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <RouterLink to="/users" class="btn-secondary">ยกเลิก</RouterLink>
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
import { ROLE_OPTIONS } from '../../utils/format'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => Boolean(route.params.id))

const form = ref({
  email: '',
  password: '',
  full_name: '',
  department: '',
  role: 'assessee',
})

const message = ref('')
const isLoading = ref(false)
const isSaving = ref(false)

async function loadUser() {
  isLoading.value = true

  try {
    const res = await api.get(`/users/${route.params.id}`)
    const user = res.data.data.user

    form.value = {
      email: user.email,
      password: '',
      full_name: user.full_name,
      department: user.department,
      role: user.role,
    }
  } catch (err) {
    message.value = err.response?.data?.message || 'โหลดข้อมูลบุคลากรไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

async function handleSubmit() {
  isSaving.value = true
  message.value = ''

  try {
    if (isEdit.value) {
      // PUT /api/users/:id รับเฉพาะ full_name, department, role
      await api.put(`/users/${route.params.id}`, {
        full_name: form.value.full_name,
        department: form.value.department,
        role: form.value.role,
      })
    } else {
      await api.post('/users', {
        email: form.value.email,
        password: form.value.password,
        full_name: form.value.full_name,
        department: form.value.department,
        role: form.value.role,
      })
    }

    router.push({ name: 'users', query: { saved: '1' } })
  } catch (err) {
    message.value = err.response?.data?.message || 'บันทึกข้อมูลไม่สำเร็จ'
  } finally {
    isSaving.value = false
  }
}

onMounted(() => {
  if (isEdit.value) {
    loadUser()
  }
})
</script>

<style scoped>
/* ฟอร์มเพิ่มและแก้ไขบุคลากร */
</style>
