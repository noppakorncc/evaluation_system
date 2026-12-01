<script setup>
import { computed } from 'vue';

const props = defineProps({
    status: {
        type: String,
        default: 'draft'
    }
});

const labels = {
    draft: 'ฉบับร่าง',
    submitted: 'ส่งแล้ว',
    approved: 'อนุมัติแล้ว',
    returned: 'ส่งกลับแก้ไข',
    pending: 'รอดำเนินการ',
    open: 'เปิดใช้งาน',
    closed: 'ปิดอยู่',
    upcoming: 'ยังไม่เริ่ม',
    ended: 'สิ้นสุดแล้ว'
};

const colors = {
    draft: 'bg-slate-100 text-slate-600',
    submitted: 'bg-blue-50 text-blue-700',
    approved: 'bg-emerald-50 text-emerald-700',
    returned: 'bg-amber-50 text-amber-700',
    pending: 'bg-slate-100 text-slate-600',
    open: 'bg-emerald-50 text-emerald-700',
    closed: 'bg-amber-50 text-amber-700',
    upcoming: 'bg-blue-50 text-blue-700',
    ended: 'bg-slate-100 text-slate-500'
};

const label = computed(() => labels[props.status] || props.status);
const color = computed(() => colors[props.status] || colors.draft);
</script>

<template>
    <span class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium" :class="color">
        {{ label }}
    </span>
</template>
