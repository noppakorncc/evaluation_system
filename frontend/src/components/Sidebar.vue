<script setup>
import { useRoute } from 'vue-router';
import Icon from './Icon.vue';
import { getStoredUser, roleLabels } from '../utils';

defineProps({
    open: Boolean
});

defineEmits(['close']);

const route = useRoute();
const user = getStoredUser();
const role = localStorage.getItem('role') || user.role || '';

const menus = {
    admin: [
        { to: '/dashboard', label: 'ภาพรวม', icon: 'dashboard' },
        { to: '/personnel', label: 'บุคลากร', icon: 'users' },
        { to: '/rounds', label: 'รอบประเมิน', icon: 'calendar' },
        { to: '/topics', label: 'หัวข้อประเมิน', icon: 'folder' },
        { to: '/indicators', label: 'ตัวชี้วัด', icon: 'target' },
        { to: '/assignments', label: 'การมอบหมาย', icon: 'clipboard' },
        { to: '/results', label: 'รายงานผล', icon: 'chart' }
    ],
    hr: [
        { to: '/dashboard', label: 'ภาพรวม', icon: 'dashboard' },
        { to: '/personnel', label: 'บุคลากร', icon: 'users' },
        { to: '/rounds', label: 'รอบประเมิน', icon: 'calendar' },
        { to: '/topics', label: 'หัวข้อประเมิน', icon: 'folder' },
        { to: '/indicators', label: 'ตัวชี้วัด', icon: 'target' },
        { to: '/assignments', label: 'การมอบหมาย', icon: 'clipboard' },
        { to: '/results', label: 'รายงานผล', icon: 'chart' }
    ],
    assessee: [
        { to: '/dashboard', label: 'ภาพรวม', icon: 'dashboard' },
        { to: '/self-assessments', label: 'ประเมินตนเอง', icon: 'clipboard' },
        { to: '/my-results', label: 'ผลของฉัน', icon: 'award' }
    ],
    evaluator: [
        { to: '/dashboard', label: 'ภาพรวม', icon: 'dashboard' },
        { to: '/assigned', label: 'งานที่ต้องประเมิน', icon: 'clipboard' }
    ],
    chair: [
        { to: '/dashboard', label: 'ภาพรวม', icon: 'dashboard' },
        { to: '/approvals', label: 'รายการรออนุมัติ', icon: 'check' },
        { to: '/results', label: 'รายงานผล', icon: 'chart' }
    ]
};

const items = menus[role] || [];

const isActive = (path) => {
    return route.path === path || route.path.startsWith(`${path}/`);
};
</script>

<template>
    <div>
        <div
            v-if="open"
            class="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
            @click="$emit('close')"
        ></div>

        <aside
            class="fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-300 transition-transform duration-200 lg:translate-x-0"
            :class="open ? 'translate-x-0' : '-translate-x-full'"
        >
            <div class="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
                <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                    <Icon name="check" class="h-5 w-5" />
                </div>

                <div class="min-w-0">
                    <p class="truncate text-sm font-semibold text-white">ระบบประเมินบุคลากร</p>
                    <p class="text-xs text-slate-400">Personnel Evaluation</p>
                </div>

                <button
                    type="button"
                    class="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
                    aria-label="ปิดเมนู"
                    @click="$emit('close')"
                >
                    <Icon name="close" class="h-5 w-5" />
                </button>
            </div>

            <nav class="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                <RouterLink
                    v-for="item in items"
                    :key="item.to"
                    :to="item.to"
                    class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition"
                    :class="isActive(item.to)
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'"
                    @click="$emit('close')"
                >
                    <Icon :name="item.icon" class="h-5 w-5 shrink-0" />
                    <span>{{ item.label }}</span>
                </RouterLink>
            </nav>

            <div class="border-t border-slate-800 p-4">
                <p class="text-xs text-slate-500">เข้าสู่ระบบในฐานะ</p>
                <p class="mt-1 truncate text-sm font-medium text-white">{{ user.full_name || '-' }}</p>
                <p class="truncate text-xs text-slate-400">{{ roleLabels[role] || role }}</p>
            </div>
        </aside>
    </div>
</template>
