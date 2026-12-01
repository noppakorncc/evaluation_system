<script setup>
defineProps({
    text: {
        type: String,
        default: 'กำลังโหลด...'
    }
});
</script>

<template>
    <div class="flex items-center justify-center gap-3 py-10 text-sm text-slate-500">
        <span class="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600"></span>
        <span>{{ text }}</span>
    </div>
</template>
