<template>
  <div class="min-h-screen bg-slate-100">
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-20 bg-slate-900/50 lg:hidden"
      @click="sidebarOpen = false"
    ></div>

    <Sidebar :user="user" :open="sidebarOpen" @close="sidebarOpen = false" />

    <div class="lg:pl-64">
      <Navbar
        :user="user"
        :page-title="pageTitle"
        @toggle-sidebar="sidebarOpen = !sidebarOpen"
      />

      <main class="px-4 py-6 lg:px-8">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from '../components/Sidebar.vue'
import Navbar from '../components/Navbar.vue'
import api, { getStoredUser, saveUser } from '../services/api'

const route = useRoute()

const sidebarOpen = ref(false)
const user = ref(getStoredUser())

const pageTitle = computed(() => route.meta.title || 'แดชบอร์ด')

// ดึงข้อมูลผู้ใช้ล่าสุดจาก Backend เพื่อให้ Role และแผนกตรงเสมอ
async function loadProfile() {
  try {
    const res = await api.get('/auth/me')
    user.value = res.data.data.user
    saveUser(user.value)
  } catch (err) {
    // หาก Token หมดอายุ Interceptor จะพากลับหน้า Login เอง
  }
}

onMounted(loadProfile)
</script>

<style scoped>
main {
  min-height: calc(100vh - 4rem);
}
</style>
