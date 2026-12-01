<template>
  <AuthLayout>
    <div class="card p-6 sm:p-8">
      <h2 class="text-xl font-semibold text-slate-800">สมัครสมาชิก</h2>
      <p class="mt-1 text-sm text-slate-500">
        บัญชีที่สมัครเองจะได้รับสิทธิ์ "ผู้รับการประเมิน" เท่านั้น
      </p>

      <p v-if="message" class="alert-error mt-5">{{ message }}</p>

      <form class="mt-5 space-y-4" @submit.prevent="handleRegister">
        <div>
          <label class="label" for="full_name">ชื่อ-นามสกุล</label>
          <input
            id="full_name"
            v-model="full_name"
            type="text"
            class="input"
            placeholder="เช่น สมชาย ใจดี"
            required
          />
        </div>

        <div>
          <label class="label" for="department">แผนก / ฝ่าย</label>
          <input
            id="department"
            v-model="department"
            type="text"
            class="input"
            placeholder="เช่น ฝ่ายวิชาการ"
            required
          />
        </div>

        <div>
          <label class="label" for="email">อีเมล</label>
          <input
            id="email"
            v-model="email"
            type="email"
            class="input"
            placeholder="example@mail.com"
            autocomplete="email"
            required
          />
        </div>

        <div>
          <label class="label" for="password">รหัสผ่าน</label>
          <input
            id="password"
            v-model="password"
            type="password"
            class="input"
            placeholder="กำหนดรหัสผ่าน"
            autocomplete="new-password"
            minlength="6"
            required
          />
        </div>

        <button type="submit" class="btn-primary w-full" :disabled="isLoading">
          {{ isLoading ? 'กำลังสมัคร...' : 'สมัครสมาชิก' }}
        </button>
      </form>

      <p class="mt-5 text-center text-sm text-slate-500">
        มีบัญชีอยู่แล้ว?
        <RouterLink to="/login" class="font-medium text-blue-700 hover:underline">
          เข้าสู่ระบบ
        </RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AuthLayout from '../layouts/AuthLayout.vue'
import api from '../services/api'

const router = useRouter()

const full_name = ref('')
const department = ref('')
const email = ref('')
const password = ref('')
const message = ref('')
const isLoading = ref(false)

async function handleRegister() {
  isLoading.value = true
  message.value = ''

  try {
    // Backend กำหนด role = assessee ให้เองเสมอ จึงไม่ส่ง role จากหน้าเว็บ
    await api.post('/auth/register', {
      email: email.value,
      password: password.value,
      full_name: full_name.value,
      department: department.value,
    })

    router.push({ path: '/login', query: { registered: '1' } })
  } catch (err) {
    message.value = err.response?.data?.message || 'สมัครสมาชิกไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
/* หน้าสมัครสมาชิก */
</style>
