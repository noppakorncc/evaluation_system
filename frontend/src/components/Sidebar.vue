<template>
  <aside
    class="fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-[#0b1f3a] text-slate-200 transition-transform duration-200"
    :class="open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
  >
    <div class="flex items-center gap-3 border-b border-white/10 px-5 py-5">
      <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
        PE
      </div>
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold text-white">ระบบประเมินบุคลากร</p>
        <p class="text-xs text-slate-400">Personnel Evaluation</p>
      </div>
    </div>

    <div class="border-b border-white/10 px-5 py-4">
      <p class="text-xs text-blue-300">{{ roleLabel(user?.role) }}</p>
      <p class="truncate text-sm font-medium text-white">{{ user?.full_name || '-' }}</p>
      <p class="truncate text-xs text-slate-400">{{ user?.department || '-' }}</p>
    </div>

    <nav class="flex-1 overflow-y-auto px-3 py-4">
      <p class="px-2 pb-2 text-[11px] uppercase tracking-wider text-slate-500">เมนูหลัก</p>

      <RouterLink
        v-for="item in menu"
        :key="item.to"
        :to="item.to"
        class="mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition"
        :class="
          isActive(item.to)
            ? 'bg-blue-600 font-medium text-white shadow-sm'
            : 'text-slate-300 hover:bg-white/10 hover:text-white'
        "
        @click="$emit('close')"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="h-5 w-5 shrink-0"
        >
          <path :d="item.icon" />
        </svg>
        <span class="truncate">{{ item.label }}</span>
      </RouterLink>
    </nav>

    <div class="border-t border-white/10 px-5 py-4 text-xs text-slate-500">
      เวอร์ชัน 1.0 · ระบบสารสนเทศ
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { roleLabel } from '../utils/format'

const props = defineProps({
  user: {
    type: Object,
    default: null,
  },
  open: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['close'])

const route = useRoute()

// เมนูแสดงตามสิทธิ์ของผู้ใช้งาน (Backend ยังตรวจสอบสิทธิ์จริงทุกครั้ง)
const menu = computed(() => {
  const role = props.user?.role
  const items = [
    {
      to: '/dashboard',
      label: 'แดชบอร์ด',
      icon: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5',
    },
    {
      to: '/assessments',
      label: 'แบบประเมิน',
      icon: 'M7 4h10a2 2 0 0 1 2 2v14H5V6a2 2 0 0 1 2-2zM9 10h6M9 14h6',
    },
    {
      to: '/rounds',
      label: 'รอบประเมิน',
      icon: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1z',
    },
  ]

  if (['admin', 'hr'].includes(role)) {
    items.push({
      to: '/topics',
      label: 'หัวข้อและตัวชี้วัด',
      icon: 'M4 6h16M4 12h10M4 18h7',
    })
  }

  if (['admin', 'hr', 'chair'].includes(role)) {
    items.push({
      to: '/assignments',
      label: 'มอบหมายผู้ประเมิน',
      icon: 'M16 21v-2a4 4 0 0 0-3-3.87M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M2 21v-2a4 4 0 0 1 3-3.87',
    })
  }

  if (['chair', 'admin'].includes(role)) {
    items.push({
      to: '/approvals',
      label: 'รออนุมัติผล',
      icon: 'M9 12l2 2 4-4M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4z',
    })
  }

  items.push({
    to: '/results',
    label: 'ผลการประเมิน',
    icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  })

  if (['admin', 'hr', 'chair'].includes(role)) {
    items.push({
      to: '/reports',
      label: 'รายงาน',
      icon: 'M7 4h7l4 4v12H7zM14 4v4h4M9 13h6M9 17h4',
    })
  }

  if (['admin', 'hr'].includes(role)) {
    items.push({
      to: '/users',
      label: 'บุคลากร',
      icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
    })
  }

  return items
})

function isActive(path) {
  return route.path === path || route.path.startsWith(path + '/')
}
</script>

<style scoped>
aside {
  scrollbar-width: thin;
}
</style>
