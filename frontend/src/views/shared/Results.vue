<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../../api';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import { formatScore, getErrorMessage } from '../../utils';

const results = ref([]);
const rounds = ref([]);
const search = ref('');
const roundFilter = ref('');
const departmentFilter = ref('');

const loading = ref(false);
const error = ref(false);
const message = ref('');

const departments = computed(() => {
    return [...new Set(results.value.map((result) => result.assessee_department).filter(Boolean))].sort();
});

const filteredResults = computed(() => {
    const keyword = search.value.toLowerCase().trim();

    return results.value.filter((result) => {
        const matchRound = !roundFilter.value || String(result.round_id) === String(roundFilter.value);
        const matchDepartment = !departmentFilter.value || result.assessee_department === departmentFilter.value;
        const matchKeyword = !keyword
            || (result.assessee_name || '').toLowerCase().includes(keyword)
            || (result.assessee_department || '').toLowerCase().includes(keyword)
            || (result.round_title || '').toLowerCase().includes(keyword);

        return matchRound && matchDepartment && matchKeyword;
    });
});

const averageScore = computed(() => {
    if (!filteredResults.value.length) {
        return '-';
    }

    const total = filteredResults.value.reduce((sum, result) => sum + Number(result.final_score), 0);
    return formatScore(total / filteredResults.value.length);
});

const topScore = computed(() => {
    if (!filteredResults.value.length) {
        return '-';
    }

    return formatScore(Math.max(...filteredResults.value.map((result) => Number(result.final_score))));
});

const uniqueAssessees = computed(() => {
    return new Set(filteredResults.value.map((result) => result.assessee_id)).size;
});

const getResults = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const [resultsResponse, roundsResponse] = await Promise.all([
            api.get('/results'),
            api.get('/rounds')
        ]);

        results.value = resultsResponse.data.data.results;
        rounds.value = roundsResponse.data.data.rounds;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดรายงานผลได้');
    }
    finally {
        loading.value = false;
    }
};

const exportCsv = () => {
    if (!filteredResults.value.length) {
        error.value = true;
        message.value = 'ไม่มีข้อมูลสำหรับส่งออก';
        return;
    }

    const rows = [
        ['รอบประเมิน', 'ผู้รับการประเมิน', 'หน่วยงาน', 'จำนวนผู้ประเมิน', 'คะแนนสุดท้าย'],
        ...filteredResults.value.map((result) => [
            result.round_title,
            result.assessee_name,
            result.assessee_department,
            result.evaluator_count,
            Number(result.final_score).toFixed(2)
        ])
    ];

    const csv = rows
        .map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\r\n');

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'evaluation-results.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
};

onMounted(getResults);
</script>

<template>
    <div class="space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 class="page-title">รายงานผลการประเมิน</h1>
                <p class="page-subtitle">สรุปคะแนนสุดท้ายจากผลการประเมินที่ได้รับการอนุมัติแล้ว</p>
            </div>

            <button type="button" class="btn btn-secondary" :disabled="!filteredResults.length" @click="exportCsv">
                <Icon name="download" class="h-4 w-4" />
                ส่งออก CSV
            </button>
        </div>

        <div v-if="message" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button v-if="error" type="button" class="font-medium underline" @click="getResults">ลองใหม่</button>
            <button v-else type="button" class="text-current/70 hover:text-current" @click="message = ''">
                <Icon name="close" class="h-4 w-4" />
            </button>
        </div>

        <Loading v-if="loading" text="กำลังโหลดรายงานผล..." />

        <template v-else>
            <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div class="card p-5">
                    <p class="text-sm text-slate-500">รายการผลประเมิน</p>
                    <p class="mt-2 text-3xl font-semibold text-slate-900">{{ filteredResults.length }}</p>
                </div>

                <div class="card p-5">
                    <p class="text-sm text-slate-500">บุคลากรที่มีผล</p>
                    <p class="mt-2 text-3xl font-semibold text-indigo-600">{{ uniqueAssessees }}</p>
                </div>

                <div class="card p-5">
                    <p class="text-sm text-slate-500">คะแนนเฉลี่ย</p>
                    <p class="mt-2 text-3xl font-semibold text-blue-600">{{ averageScore }}</p>
                </div>

                <div class="card p-5">
                    <p class="text-sm text-slate-500">คะแนนสูงสุด</p>
                    <p class="mt-2 text-3xl font-semibold text-emerald-600">{{ topScore }}</p>
                </div>
            </div>

            <div class="card overflow-hidden">
                <div class="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center">
                    <div class="relative flex-1">
                        <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input v-model="search" type="text" class="input pl-10" placeholder="ค้นหาชื่อหรือหน่วยงาน..." />
                    </div>

                    <select v-model="roundFilter" class="input lg:w-60">
                        <option value="">ทุกรอบประเมิน</option>
                        <option v-for="round in rounds" :key="round.id" :value="String(round.id)">
                            {{ round.title }}
                        </option>
                    </select>

                    <select v-model="departmentFilter" class="input lg:w-52">
                        <option value="">ทุกหน่วยงาน</option>
                        <option v-for="department in departments" :key="department" :value="department">
                            {{ department }}
                        </option>
                    </select>
                </div>

                <div v-if="filteredResults.length" class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-slate-50">
                            <tr>
                                <th class="table-th">ผู้รับการประเมิน</th>
                                <th class="table-th">หน่วยงาน</th>
                                <th class="table-th">รอบประเมิน</th>
                                <th class="table-th">ผู้ประเมิน</th>
                                <th class="table-th">คะแนนสุดท้าย</th>
                                <th class="table-th min-w-40">ระดับคะแนน</th>
                            </tr>
                        </thead>

                        <tbody class="divide-y divide-slate-100">
                            <tr v-for="result in filteredResults" :key="`${result.round_id}-${result.assessee_id}`" class="hover:bg-slate-50">
                                <td class="table-td">
                                    <div class="flex items-center gap-3">
                                        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                            {{ (result.assessee_name || 'U').charAt(0) }}
                                        </div>
                                        <span class="font-medium text-slate-800">{{ result.assessee_name }}</span>
                                    </div>
                                </td>

                                <td class="table-td">{{ result.assessee_department }}</td>
                                <td class="table-td">{{ result.round_title }}</td>
                                <td class="table-td">{{ result.evaluator_count }} คน</td>

                                <td class="table-td">
                                    <span class="text-base font-semibold text-slate-900">{{ formatScore(result.final_score) }}</span>
                                    <span class="text-xs text-slate-400"> / 100</span>
                                </td>

                                <td class="table-td">
                                    <div class="flex items-center gap-2">
                                        <div class="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                class="h-full rounded-full bg-blue-600"
                                                :style="{ width: `${Math.min(Number(result.final_score), 100)}%` }"
                                            ></div>
                                        </div>
                                        <span class="text-xs text-slate-500">{{ formatScore(result.final_score) }}</span>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div v-else class="empty-state">
                    <div class="empty-icon">
                        <Icon name="chart" class="h-6 w-6" />
                    </div>
                    <p class="text-sm font-medium text-slate-700">ไม่พบผลการประเมิน</p>
                    <p class="mt-1 text-sm text-slate-500">
                        ผลจะแสดงเมื่อผู้ประเมินส่งแบบประเมินและได้รับการอนุมัติแล้ว
                    </p>
                </div>
            </div>

            <div class="alert alert-info">
                <div class="flex items-start gap-2">
                    <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                    <span>
                        รายงานนี้แสดงเฉพาะผลที่อนุมัติแล้ว และเป็นคะแนนเฉลี่ยจากผู้ประเมินทุกคน
                        คะแนนสุดท้ายคำนวณโดยระบบจากน้ำหนักของตัวชี้วัด
                    </span>
                </div>
            </div>
        </template>
    </div>
</template>
