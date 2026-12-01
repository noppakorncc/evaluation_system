<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="page-title">จัดการบุคลากร</h2>
        <p class="page-subtitle">รายชื่อผู้ใช้งานในระบบและสิทธิ์การใช้งาน</p>
      </div>

      <RouterLink v-if="isAdmin" to="/users/create" class="btn-primary">
        เพิ่มบุคลากร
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
          placeholder="ค้นหาชื่อ อีเมล หรือแผนก"
        />
        <p class="text-sm text-slate-500">ทั้งหมด {{ filteredUsers.length }} รายการ</p>
      </div>

      <Loading v-if="isLoading" />

      <div v-else class="overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>ชื่อ-นามสกุล</th>
              <th>อีเมล</th>
              <th>แผนก / ฝ่าย</th>
              <th>สิทธิ์</th>
              <th class="text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in filteredUsers" :key="user.id">
              <td class="font-medium text-slate-800">{{ user.full_name }}</td>
              <td class="text-slate-600">{{ user.email }}</td>
              <td class="text-slate-600">{{ user.department }}</td>
              <td>
                <span class="badge" :class="roleBadgeClass(user.role)">
                  {{ roleLabel(user.role) }}
                </span>
              </td>
              <td>
                <div class="flex justify-end gap-2">
                  <RouterLink
                    v-if="isAdmin"
                    :to="`/users/${user.id}/edit`"
                    class="btn-secondary btn-sm"
                  >
                    แก้ไข
                  </RouterLink>
                  <button
                    v-if="isAdmin && currentUser?.id !== user.id"
                    type="button"
                    class="btn-danger btn-sm"
                    @click="openConfirm(user)"
                  >
                    ลบ
                  </button>
                  <span v-else-if="isAdmin" class="text-xs text-slate-400">บัญชีของฉัน</span>
                </div>
              </td>
            </tr>
            <tr v-if="filteredUsers.length === 0">
              <td colspan="5" class="empty-state">ไม่พบข้อมูลบุคลากร</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <ConfirmDialog
      :show="confirmOpen"
      title="ลบบุคลากร"
      :message="`ต้องการลบบัญชีของ ${selectedUser?.full_name || ''} ใช่หรือไม่`"
      confirm-text="ลบบุคลากร"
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
import { roleLabel } from '../../utils/format'

const route = useRoute()

const currentUser = getStoredUser()
const isAdmin = computed(() => currentUser?.role === 'admin')

const users = ref([])
const keyword = ref('')
const message = ref('')
const errorMessage = ref('')
const isLoading = ref(false)

const confirmOpen = ref(false)
const selectedUser = ref(null)
const isDeleting = ref(false)

const filteredUsers = computed(() => {
  const search = keyword.value.trim().toLowerCase()

  if (!search) {
    return users.value
  }

  return users.value.filter((user) => {
    return (
      user.full_name.toLowerCase().includes(search) ||
      user.email.toLowerCase().includes(search) ||
      user.department.toLowerCase().includes(search) ||
      roleLabel(user.role).toLowerCase().includes(search)
    )
  })
})

function roleBadgeClass(role) {
  if (role === 'admin') {
    return 'bg-indigo-100 text-indigo-700'
  }

  if (role === 'hr') {
    return 'bg-sky-100 text-sky-700'
  }

  if (role === 'chair') {
    return 'bg-purple-100 text-purple-700'
  }

  if (role === 'evaluator') {
    return 'bg-blue-100 text-blue-700'
  }

  return 'bg-slate-100 text-slate-600'
}

async function loadUsers() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const res = await api.get('/users')
    users.value = res.data.data.users || []
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'โหลดข้อมูลบุคลากรไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

function openConfirm(user) {
  selectedUser.value = user
  confirmOpen.value = true
}

async function handleDelete() {
  isDeleting.value = true
  message.value = ''
  errorMessage.value = ''

  try {
    await api.delete(`/users/${selectedUser.value.id}`)
    message.value = 'ลบบุคลากรสำเร็จ'
    confirmOpen.value = false
    await loadUsers()
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'ลบบุคลากรไม่สำเร็จ'
    confirmOpen.value = false
  } finally {
    isDeleting.value = false
  }
}

onMounted(() => {
  if (route.query.saved === '1') {
    message.value = 'บันทึกข้อมูลบุคลากรสำเร็จ'
  }

  loadUsers()
})
</script>

<style scoped>
/* หน้ารายชื่อบุคลากร */
</style>
