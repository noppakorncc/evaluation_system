<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../../api';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { formatDateTime, formatScore, getErrorMessage } from '../../utils';

const assessments = ref([]);
const search = ref('');
const statusFilter = ref('');
const loading = ref(false);
const error = ref(false);
const message = ref('');

const filteredAssessments = computed(() => {
    const keyword = search.value.toLowerCase().trim();

    return assessments.value.filter((assessment) => {
        const matchStatus = !statusFilter.value || assessment.status === statusFilter.value;
        const matchKeyword = !keyword
            || (assessment.assessee_name || '').toLowerCase().includes(keyword)
            || (assessment.assessee_department || '').toLowerCase().includes(keyword)
            || (assessment.round_title || '').toLowerCase().includes(keyword);

        return matchStatus && matchKeyword;
    });
});

const countByStatus = (status) => {
    return assessments.value.filter((assessment) => assessment.status === status).length;
};

const getAssigned = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const response = await api.get('/assessments/assigned');
        assessments.value = response.data.data.assessments;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดงานที่ต้องประเมินได้');
    }
    finally {
        loading.value = false;
    }
};

const canEdit = (assessment) => {
    return assessment.status === 'draft' || assessment.status === 'returned';
};

onMounted(getAssigned);
</script>

<template>
    <div class="space-y-6">
        <div>
            <h1 class="page-title">งานที่ต้องประเมิน</h1>
            <p class="page-subtitle">รายการผู้รับการประเมินที่ได้รับมอบหมายให้คุณให้คะแนน</p>
        </div>

        <div v-if="message" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button v-if="error" type="button" class="font-medium underline" @click="getAssigned">ลองใหม่</button>
        </div>

        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div class="card p-5">
                <p class="text-sm text-slate-500">งานทั้งหมด</p>
                <p class="mt-2 text-3xl font-semibold text-slate-900">{{ assessments.length }}</p>
            </div>

            <div class="card p-5">
                <p class="text-sm text-slate-500">ฉบับร่าง</p>
                <p class="mt-2 text-3xl font-semibold text-amber-600">{{ countByStatus('draft') }}</p>
            </div>

            <div class="card p-5">
                <p class="text-sm text-slate-500">ส่งแล้ว</p>
                <p class="mt-2 text-3xl font-semibold text-blue-600">{{ countByStatus('submitted') }}</p>
            </div>

            <div class="card p-5">
                <p class="text-sm text-slate-500">อนุมัติแล้ว</p>
                <p class="mt-2 text-3xl font-semibold text-emerald-600">{{ countByStatus('approved') }}</p>
            </div>
        </div>

        <div class="card overflow-hidden">
            <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
                <div class="relative flex-1">
                    <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input v-model="search" type="text" class="input pl-10" placeholder="ค้นหาชื่อ แผนก หรือรอบประเมิน..." />
                </div>

                <select v-model="statusFilter" class="input sm:w-48">
                    <option value="">ทุกสถานะ</option>
                    <option value="draft">ฉบับร่าง</option>
                    <option value="submitted">ส่งแล้ว</option>
                    <option value="returned">ส่งกลับแก้ไข</option>
                    <option value="approved">อนุมัติแล้ว</option>
                </select>

                <span class="whitespace-nowrap text-sm text-slate-500">
                    {{ filteredAssessments.length }} รายการ
                </span>
            </div>

            <Loading v-if="loading" text="กำลังโหลดงานที่ได้รับมอบหมาย..." />

            <div v-else-if="filteredAssessments.length" class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-slate-50">
                        <tr>
                            <th class="table-th">ผู้รับการประเมิน</th>
                            <th class="table-th">รอบประเมิน</th>
                            <th class="table-th">สถานะ</th>
                            <th class="table-th">คะแนนรวม</th>
                            <th class="table-th">วันที่ส่ง</th>
                            <th class="table-th text-right">การจัดการ</th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-slate-100">
                        <tr v-for="assessment in filteredAssessments" :key="assessment.id" class="hover:bg-slate-50">
                            <td class="table-td">
                                <div class="flex items-center gap-3">
                                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                        {{ (assessment.assessee_name || 'U').charAt(0) }}
                                    </div>
                                    <div class="min-w-0">
                                        <p class="truncate font-medium text-slate-800">{{ assessment.assessee_name }}</p>
                                        <p class="truncate text-xs text-slate-500">{{ assessment.assessee_department }}</p>
                                    </div>
                                </div>
                            </td>

                            <td class="table-td">{{ assessment.round_title }}</td>
                            <td class="table-td"><StatusBadge :status="assessment.status" /></td>
                            <td class="table-td font-medium">{{ formatScore(assessment.total_score) }}</td>
                            <td class="table-td">{{ assessment.submitted_at ? formatDateTime(assessment.submitted_at) : '-' }}</td>

                            <td class="table-td">
                                <div class="flex justify-end">
                                    <RouterLink
                                        :to="`/evaluate/${assessment.id}`"
                                        class="btn btn-sm"
                                        :class="canEdit(assessment) ? 'btn-primary' : 'btn-secondary'"
                                    >
                                        <Icon :name="canEdit(assessment) ? 'edit' : 'eye'" class="h-4 w-4" />
                                        {{ canEdit(assessment) ? 'ให้คะแนน' : 'ดูรายละเอียด' }}
                                    </RouterLink>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div v-else class="empty-state">
                <div class="empty-icon">
                    <Icon name="clipboard" class="h-6 w-6" />
                </div>
                <p class="text-sm font-medium text-slate-700">ไม่พบงานที่ต้องประเมิน</p>
                <p class="mt-1 text-sm text-slate-500">งานจะแสดงเมื่อผู้ดูแลระบบมอบหมายให้คุณ</p>
            </div>
        </div>

        <div class="alert alert-info">
            <div class="flex items-start gap-2">
                <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                    ให้คะแนนครบทุกตัวชี้วัดแล้วจึงจะส่งผลการประเมินได้
                    หลังส่งแล้วจะรอประธานกรรมการตรวจสอบและอนุมัติ
                </span>
            </div>
        </div>
    </div>
</template>
