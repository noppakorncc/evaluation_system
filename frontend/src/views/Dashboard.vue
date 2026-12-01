<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import api from '../api';
import Icon from '../components/Icon.vue';
import Loading from '../components/Loading.vue';
import StatusBadge from '../components/StatusBadge.vue';
import {
    formatDate,
    getErrorMessage,
    getStoredUser,
    roleLabels,
    roundStatus
} from '../utils';

const role = localStorage.getItem('role') || '';
const user = getStoredUser();

const dashboard = ref({});
const rounds = ref([]);
const loading = ref(false);
const error = ref(false);
const message = ref('');

const today = new Date().toLocaleDateString('th-TH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
});

const openRounds = computed(() => {
    return rounds.value.filter((round) => Number(round.is_open) === 1);
});

const cards = computed(() => {
    if (role === 'assessee') {
        return [
            { label: 'แบบประเมินตนเอง', value: dashboard.value.self_total ?? 0, icon: 'clipboard', color: 'blue', to: '/self-assessments' },
            { label: 'ส่งแบบประเมินแล้ว', value: dashboard.value.self_submitted ?? 0, icon: 'check', color: 'emerald', to: '/self-assessments' },
            { label: 'ผลที่อนุมัติแล้ว', value: dashboard.value.approved_results ?? 0, icon: 'award', color: 'indigo', to: '/my-results' }
        ];
    }

    if (role === 'evaluator') {
        return [
            { label: 'งานที่ได้รับมอบหมาย', value: dashboard.value.assigned_total ?? 0, icon: 'clipboard', color: 'blue', to: '/assigned' },
            { label: 'ฉบับร่าง', value: dashboard.value.draft_total ?? 0, icon: 'edit', color: 'amber', to: '/assigned' },
            { label: 'ส่งผลแล้ว', value: dashboard.value.submitted_total ?? 0, icon: 'check', color: 'emerald', to: '/assigned' }
        ];
    }

    return [
        { label: 'บุคลากรทั้งหมด', value: dashboard.value.total_users ?? 0, icon: 'users', color: 'blue', to: role === 'chair' ? '' : '/personnel' },
        { label: 'รอบประเมิน', value: dashboard.value.total_rounds ?? 0, icon: 'calendar', color: 'indigo', to: role === 'chair' ? '' : '/rounds' },
        { label: 'แบบประเมินฉบับร่าง', value: dashboard.value.pending_assessments ?? 0, icon: 'edit', color: 'amber', to: role === 'chair' ? '/approvals' : '/assignments' },
        { label: 'ส่งแล้ว', value: dashboard.value.submitted_assessments ?? 0, icon: 'send', color: 'blue', to: role === 'chair' ? '/approvals' : '/results' },
        { label: 'อนุมัติแล้ว', value: dashboard.value.approved_assessments ?? 0, icon: 'check', color: 'emerald', to: '/results' }
    ];
});

const quickActions = computed(() => {
    if (role === 'admin') {
        return [
            { to: '/personnel', label: 'จัดการบุคลากร', icon: 'users' },
            { to: '/rounds', label: 'สร้างรอบประเมิน', icon: 'calendar' },
            { to: '/indicators', label: 'จัดการตัวชี้วัด', icon: 'target' },
            { to: '/results', label: 'ดูรายงานผล', icon: 'chart' }
        ];
    }

    if (role === 'hr') {
        return [
            { to: '/rounds', label: 'จัดการรอบประเมิน', icon: 'calendar' },
            { to: '/topics', label: 'จัดการหัวข้อ', icon: 'folder' },
            { to: '/assignments', label: 'มอบหมายผู้ประเมิน', icon: 'clipboard' },
            { to: '/results', label: 'ดูรายงานผล', icon: 'chart' }
        ];
    }

    if (role === 'assessee') {
        return [
            { to: '/self-assessments', label: 'ไปประเมินตนเอง', icon: 'clipboard' },
            { to: '/my-results', label: 'ดูผลของฉัน', icon: 'award' }
        ];
    }

    if (role === 'evaluator') {
        return [
            { to: '/assigned', label: 'ไปให้คะแนน', icon: 'clipboard' }
        ];
    }

    return [
        { to: '/approvals', label: 'ตรวจสอบรายการรออนุมัติ', icon: 'check' },
        { to: '/results', label: 'ดูรายงานผล', icon: 'chart' }
    ];
});

const roleTip = computed(() => {
    if (role === 'admin' || role === 'hr') {
        return 'ลำดับการตั้งค่ารอบ: สร้างรอบ → สร้างหัวข้อ → สร้างตัวชี้วัด (น้ำหนักรวม 100) → มอบหมายผู้ประเมิน → เปิดรอบประเมิน';
    }

    if (role === 'assessee') {
        return 'เลือกรอบที่เปิดอยู่เพื่อทำแบบประเมินตนเอง บันทึกฉบับร่างได้ และส่งได้เมื่อให้คะแนนครบทุกตัวชี้วัด';
    }

    if (role === 'evaluator') {
        return 'เปิดงานที่ได้รับมอบหมาย ให้คะแนนครบทุกตัวชี้วัด และส่งผลการประเมินเพื่อให้ประธานกรรมการตรวจสอบ';
    }

    return 'ตรวจสอบคะแนนและหลักฐานของแบบประเมินที่ส่งแล้ว จากนั้นอนุมัติหรือส่งกลับพร้อมเหตุผล';
});

const roundLink = computed(() => {
    if (role === 'assessee') {
        return '/self-assessments';
    }

    if (role === 'evaluator') {
        return '/assigned';
    }

    if (role === 'chair') {
        return '/approvals';
    }

    return '/rounds';
});

const iconColors = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    indigo: 'bg-indigo-50 text-indigo-600'
};

const getDashboard = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const [dashboardResponse, roundsResponse] = await Promise.all([
            api.get('/dashboard'),
            api.get('/rounds')
        ]);

        dashboard.value = dashboardResponse.data.data.dashboard;
        rounds.value = roundsResponse.data.data.rounds;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดข้อมูลภาพรวมได้');
    }
    finally {
        loading.value = false;
    }
};

onMounted(getDashboard);
</script>

<template>
    <div class="space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
                <p class="text-sm text-slate-500">{{ today }}</p>
                <h1 class="mt-1 text-2xl font-semibold text-slate-900">
                    สวัสดี, {{ user.full_name || 'ผู้ใช้งาน' }}
                </h1>
                <p class="mt-1 text-sm text-slate-500">
                    ภาพรวมการทำงานในฐานะ {{ roleLabels[role] || role }}
                </p>
            </div>

            <span class="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm ring-1 ring-slate-200">
                <span class="h-2 w-2 rounded-full bg-emerald-500"></span>
                ระบบพร้อมใช้งาน
            </span>
        </div>

        <div v-if="message" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button v-if="error" type="button" class="font-medium underline" @click="getDashboard">ลองใหม่</button>
        </div>

        <Loading v-if="loading" text="กำลังโหลดข้อมูลภาพรวม..." />

        <template v-else>
            <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <component
                    :is="card.to ? RouterLink : 'div'"
                    v-for="card in cards"
                    :key="card.label"
                    :to="card.to || undefined"
                    class="card p-5 transition"
                    :class="card.to ? 'hover:-translate-y-0.5 hover:shadow-md' : ''"
                >
                    <div class="flex items-start justify-between gap-3">
                        <div>
                            <p class="text-sm text-slate-500">{{ card.label }}</p>
                            <p class="mt-2 text-3xl font-semibold text-slate-900">{{ card.value }}</p>
                        </div>

                        <span class="flex h-10 w-10 items-center justify-center rounded-lg" :class="iconColors[card.color]">
                            <Icon :name="card.icon" class="h-5 w-5" />
                        </span>
                    </div>
                </component>
            </div>

            <div class="grid gap-6 lg:grid-cols-3">
                <div class="card card-pad lg:col-span-2">
                    <div class="flex items-center justify-between gap-3">
                        <div>
                            <h2 class="section-title">รอบประเมินที่เปิดอยู่</h2>
                            <p class="mt-1 text-sm text-slate-500">รอบที่สามารถดำเนินการประเมินได้ในขณะนี้</p>
                        </div>
                        <RouterLink :to="roundLink" class="btn btn-secondary btn-sm">ดูทั้งหมด</RouterLink>
                    </div>

                    <div v-if="openRounds.length" class="mt-5 space-y-3">
                        <div
                            v-for="round in openRounds"
                            :key="round.id"
                            class="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
                        >
                            <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
                                <Icon name="calendar" class="h-4 w-4" />
                            </div>

                            <div class="min-w-0 flex-1">
                                <p class="truncate text-sm font-medium text-slate-800">{{ round.title }}</p>
                                <p class="mt-0.5 text-xs text-slate-500">
                                    {{ formatDate(round.start_date) }} – {{ formatDate(round.end_date) }}
                                </p>
                            </div>

                            <StatusBadge :status="roundStatus(round)" />
                        </div>
                    </div>

                    <div v-else class="empty-state">
                        <div class="empty-icon">
                            <Icon name="calendar" class="h-6 w-6" />
                        </div>
                        <p class="text-sm font-medium text-slate-700">ยังไม่มีรอบประเมินที่เปิดอยู่</p>
                        <p class="mt-1 text-sm text-slate-500">เมื่อเปิดรอบแล้ว รายการจะแสดงที่นี่</p>
                    </div>
                </div>

                <div class="card card-pad">
                    <h2 class="section-title">ทางลัด</h2>
                    <p class="mt-1 text-sm text-slate-500">เข้าถึงฟังก์ชันที่ใช้บ่อย</p>

                    <div class="mt-5 space-y-2">
                        <RouterLink
                            v-for="action in quickActions"
                            :key="action.to"
                            :to="action.to"
                            class="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-3 text-sm font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                            <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                                <Icon :name="action.icon" class="h-4 w-4" />
                            </span>
                            <span class="flex-1">{{ action.label }}</span>
                            <Icon name="chevron-right" class="h-4 w-4 text-slate-400" />
                        </RouterLink>
                    </div>
                </div>
            </div>

            <div class="alert alert-info">
                <div class="flex items-start gap-3">
                    <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                        <p class="font-medium">คำแนะนำการใช้งาน</p>
                        <p class="mt-1 leading-6">{{ roleTip }}</p>
                    </div>
                </div>
            </div>
        </template>
    </div>
</template>
