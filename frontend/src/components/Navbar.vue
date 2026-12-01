<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Icon from './Icon.vue';
import { clearAuth, getStoredUser, roleLabels } from '../utils';

defineEmits(['toggle-menu']);

const route = useRoute();
const router = useRouter();
const user = getStoredUser();
const role = localStorage.getItem('role') || user.role || '';

const initial = computed(() => {
    return (user.full_name || 'U').charAt(0);
});

const logout = () => {
    clearAuth();
    router.push('/login');
};
</script>

<template>
    <header class="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-6">
        <button
            type="button"
            class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="เปิดเมนู"
            @click="$emit('toggle-menu')"
        >
            <Icon name="menu" class="h-5 w-5" />
        </button>

        <div class="min-w-0">
            <h1 class="truncate text-base font-semibold text-slate-900">
                {{ route.meta.title || 'ระบบประเมินบุคลากร' }}
            </h1>
        </div>

        <div class="ml-auto flex items-center gap-3">
            <div class="hidden text-right sm:block">
                <p class="max-w-48 truncate text-sm font-medium text-slate-800">{{ user.full_name || '-' }}</p>
                <p class="text-xs text-slate-500">{{ roleLabels[role] || role }}</p>
            </div>

            <div class="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                {{ initial }}
            </div>

            <button
                type="button"
                class="btn btn-secondary !px-3"
                title="ออกจากระบบ"
                @click="logout"
            >
                <Icon name="logout" class="h-5 w-5" />
                <span class="hidden sm:inline">ออกจากระบบ</span>
            </button>
        </div>
    </header>
</template>
