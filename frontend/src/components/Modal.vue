<script setup>
import Icon from './Icon.vue';

defineProps({
    show: Boolean,
    title: {
        type: String,
        default: ''
    },
    width: {
        type: String,
        default: 'max-w-lg'
    }
});

defineEmits(['close']);
</script>

<template>
    <Teleport to="body">
        <div
            v-if="show"
            class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            @click.self="$emit('close')"
        >
            <div class="w-full" :class="width">
                <div class="card max-h-[90vh] overflow-y-auto">
                    <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                        <h3 class="text-lg font-semibold text-slate-900">{{ title }}</h3>

                        <button
                            type="button"
                            class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                            aria-label="ปิด"
                            @click="$emit('close')"
                        >
                            <Icon name="close" class="h-5 w-5" />
                        </button>
                    </div>

                    <div class="p-5">
                        <slot />
                    </div>

                    <div
                        v-if="$slots.footer"
                        class="flex justify-end gap-3 border-t border-slate-200 px-5 py-4"
                    >
                        <slot name="footer" />
                    </div>
                </div>
            </div>
        </div>
    </Teleport>
</template>
