<template>
  <header
    class="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-8"
  >
    <div class="flex min-w-0 items-center gap-3">
      <button
        type="button"
        class="rounded-lg border border-slate-300 p-2 text-slate-600 lg:hidden"
        aria-label="เปิดเมนู"
        @click="$emit('toggle-sidebar')"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          class="h-5 w-5"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div class="min-w-0">
        <h1 class="truncate text-base font-semibold text-slate-800">{{ pageTitle }}</h1>
        <p class="text-xs text-slate-500">ระบบประเมินบุคลากร</p>
      </div>
    </div>

    <div class="flex items-center gap-3">
      <div class="hidden text-right sm:block">
        <p class="text-sm font-medium text-slate-800">{{ user?.full_name || '-' }}</p>
        <p class="text-xs text-slate-500">
          {{ roleLabel(user?.role) }} · {{ user?.department || '-' }}
        </p>
      </div>

      <div
        class="flex h-10 w-10 items-center justify-center rounded-full bg-blue-700 text-sm font-semibold text-white"
      >
        {{ initial }}
      </div>

      <button type="button" class="btn-secondary btn-sm" @click="handleLogout">
        ออกจากระบบ
      </button>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { clearAuth } from '../services/api'
import { roleLabel } from '../utils/format'

const props = defineProps({
  user: {
    type: Object,
    default: null,
  },
  pageTitle: {
    type: String,
    default: '',
  },
})

defineEmits(['toggle-sidebar'])

const router = useRouter()

const initial = computed(() => {
  const name = props.user?.full_name || props.user?.email || '?'
  return name.charAt(0).toUpperCase()
})

function handleLogout() {
  clearAuth()
  router.push('/login')
}
</script>

<style scoped>
header {
  position: sticky;
  top: 0;
  z-index: 10;
}
</style>
