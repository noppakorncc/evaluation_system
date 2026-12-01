<template>
  <AuthLayout>
    <div class="card p-6 sm:p-8">
      <h2 class="text-xl font-semibold text-slate-800">เข้าสู่ระบบ</h2>
      <p class="mt-1 text-sm text-slate-500">
        กรุณาใช้อีเมลและรหัสผ่านที่ได้รับจากหน่วยงาน
      </p>

      <p v-if="successMessage" class="alert-success mt-5">{{ successMessage }}</p>
      <p v-if="message" class="alert-error mt-5">{{ message }}</p>

      <form class="mt-5 space-y-4" @submit.prevent="handleLogin">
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
            placeholder="กรอกรหัสผ่าน"
            autocomplete="current-password"
            required
          />
        </div>

        <button type="submit" class="btn-primary w-full" :disabled="isLoading">
          {{ isLoading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
        </button>
      </form>

      <p class="mt-5 text-center text-sm text-slate-500">
        ยังไม่มีบัญชี?
        <RouterLink to="/register" class="font-medium text-blue-700 hover:underline">
          สมัครสมาชิก
        </RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthLayout from '../layouts/AuthLayout.vue'
import api, { saveAuth } from '../services/api'

const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const message = ref('')
const successMessage = ref('')
const isLoading = ref(false)

onMounted(() => {
  if (route.query.registered === '1') {
    successMessage.value = 'สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ'
  }
})

async function handleLogin() {
  isLoading.value = true
  message.value = ''

  try {
    const res = await api.post('/auth/login', {
      email: email.value,
      password: password.value,
    })

    // Response จริง: data.user และ data.jwt_token.token
    const data = res.data.data
    saveAuth(data.jwt_token.token, data.user)

    const redirectPath = route.query.redirect

    if (typeof redirectPath === 'string') {
      router.push(redirectPath)
    } else {
      router.push('/dashboard')
    }
  } catch (err) {
    message.value = err.response?.data?.message || 'เข้าสู่ระบบไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
/* หน้าเข้าสู่ระบบ ใช้ Layout เดียวกับหน้าสมัครสมาชิก */
</style>
