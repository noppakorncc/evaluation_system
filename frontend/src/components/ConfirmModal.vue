<script setup>
import Icon from './Icon.vue';

defineProps({
    show: Boolean,
    title: {
        type: String,
        default: 'ยืนยันการทำรายการ'
    },
    message: {
        type: String,
        default: ''
    },
    confirmText: {
        type: String,
        default: 'ยืนยัน'
    },
    loading: Boolean,
    danger: {
        type: Boolean,
        default: true
    }
});

defineEmits(['confirm', 'cancel']);
</script>

<template>
    <Teleport to="body">
        <div
            v-if="show"
            class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            @click.self="$emit('cancel')"
        >
            <div class="card w-full max-w-md p-6">
                <div class="flex gap-4">
                    <div
                        class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                        :class="danger ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'"
                    >
                        <Icon :name="danger ? 'warning' : 'info'" class="h-6 w-6" />
                    </div>

                    <div class="min-w-0">
                        <h3 class="text-lg font-semibold text-slate-900">{{ title }}</h3>
                        <p v-if="message" class="mt-1 text-sm leading-6 text-slate-500">
                            {{ message }}
                        </p>
                    </div>
                </div>

                <div class="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        class="btn btn-secondary"
                        :disabled="loading"
                        @click="$emit('cancel')"
                    >
                        ยกเลิก
                    </button>

                    <button
                        type="button"
                        class="btn"
                        :class="danger ? 'btn-danger' : 'btn-primary'"
                        :disabled="loading"
                        @click="$emit('confirm')"
                    >
                        {{ loading ? 'กำลังดำเนินการ...' : confirmText }}
                    </button>
                </div>
            </div>
        </div>
    </Teleport>
</template>
