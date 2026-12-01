<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../../api';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { formatDateTime, formatScore, getErrorMessage } from '../../utils';

const approvals = ref([]);
const search = ref('');
const loading = ref(false);
const error = ref(false);
const message = ref('');

const filteredApprovals = computed(() => {
    const keyword = search.value.toLowerCase().trim();

    return approvals.value.filter((approval) => {
        return !keyword
            || (approval.assessee_name || '').toLowerCase().includes(keyword)
            || (approval.evaluator_name || '').toLowerCase().includes(keyword)
            || (approval.round_title || '').toLowerCase().includes(keyword);
    });
});

const averageScore = computed(() => {
    if (!approvals.value.length) {
        return '-';
    }

    const total = approvals.value.reduce((sum, approval) => sum + Number(approval.total_score), 0);
    return formatScore(total / approvals.value.length);
});

const getApprovals = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const response = await api.get('/approvals');
        approvals.value = response.data.data.approvals;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดรายการรออนุมัติได้');
    }
    finally {
        loading.value = false;
    }
};

onMounted(getApprovals);
</script>

<template>
    <div class="space-y-6">
        <div>
            <h1 class="page-title">รายการรออนุมัติ</h1>
            <p class="page-subtitle">ตรวจสอบผลการประเมินของผู้ประเมินก่อนอนุมัติ</p>
        </div>

        <div v-if="message" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button v-if="error" type="button" class="font-medium underline" @click="getApprovals">ลองใหม่</button>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
            <div class="card p-5">
                <p class="text-sm text-slate-500">รายการรออนุมัติ</p>
                <p class="mt-2 text-3xl font-semibold text-slate-900">{{ approvals.length }}</p>
            </div>

            <div class="card p-5">
                <p class="text-sm text-slate-500">คะแนนเฉลี่ยของรายการที่ส่งแล้ว</p>
                <p class="mt-2 text-3xl font-semibold text-blue-600">{{ averageScore }}</p>
            </div>
        </div>

        <div class="card overflow-hidden">
            <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
                <div class="relative flex-1">
                    <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input v-model="search" type="text" class="input pl-10" placeholder="ค้นหาผู้รับการประเมิน ผู้ประเมิน หรือรอบ..." />
                </div>

                <span class="whitespace-nowrap text-sm text-slate-500">
                    แสดง {{ filteredApprovals.length }} รายการ
                </span>
            </div>

            <Loading v-if="loading" text="กำลังโหลดรายการรออนุมัติ..." />

            <div v-else-if="filteredApprovals.length" class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-slate-50">
                        <tr>
                            <th class="table-th">ผู้รับการประเมิน</th>
                            <th class="table-th">ผู้ประเมิน</th>
                            <th class="table-th">รอบประเมิน</th>
                            <th class="table-th">คะแนนรวม</th>
                            <th class="table-th">วันที่ส่ง</th>
                            <th class="table-th">สถานะ</th>
                            <th class="table-th text-right">การจัดการ</th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-slate-100">
                        <tr v-for="approval in filteredApprovals" :key="approval.id" class="hover:bg-slate-50">
                            <td class="table-td">
                                <div class="flex items-center gap-3">
                                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                        {{ (approval.assessee_name || 'U').charAt(0) }}
                                    </div>
                                    <span class="font-medium text-slate-800">{{ approval.assessee_name }}</span>
                                </div>
                            </td>

                            <td class="table-td">{{ approval.evaluator_name }}</td>
                            <td class="table-td">{{ approval.round_title }}</td>
                            <td class="table-td font-medium">{{ formatScore(approval.total_score) }}</td>
                            <td class="table-td">{{ formatDateTime(approval.submitted_at) }}</td>
                            <td class="table-td"><StatusBadge :status="approval.status" /></td>

                            <td class="table-td">
                                <div class="flex justify-end">
                                    <RouterLink :to="`/approvals/${approval.id}`" class="btn btn-primary btn-sm">
                                        <Icon name="eye" class="h-4 w-4" />
                                        ตรวจสอบ
                                    </RouterLink>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div v-else class="empty-state">
                <div class="empty-icon">
                    <Icon name="check" class="h-6 w-6" />
                </div>
                <p class="text-sm font-medium text-slate-700">ไม่มีรายการรออนุมัติ</p>
                <p class="mt-1 text-sm text-slate-500">เมื่อผู้ประเมินส่งผลการประเมิน รายการจะแสดงที่นี่</p>
            </div>
        </div>

        <div class="alert alert-info">
            <div class="flex items-start gap-2">
                <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                    ควรตรวจสอบคะแนนและหลักฐานของทุกตัวชี้วัดก่อนอนุมัติ
                    หากพบปัญหาให้ส่งกลับพร้อมเหตุผลเพื่อให้ผู้ประเมินแก้ไข
                </span>
            </div>
        </div>
    </div>
</template>
