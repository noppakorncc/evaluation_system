<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../../api';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import { formatScore, getErrorMessage } from '../../utils';

const results = ref([]);
const loading = ref(false);
const error = ref(false);
const message = ref('');

const averageScore = computed(() => {
    if (!results.value.length) {
        return '-';
    }

    const total = results.value.reduce((sum, result) => sum + Number(result.final_score), 0);
    return formatScore(total / results.value.length);
});

const bestScore = computed(() => {
    if (!results.value.length) {
        return '-';
    }

    return formatScore(Math.max(...results.value.map((result) => Number(result.final_score))));
});

const getResults = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const response = await api.get('/results/me');
        results.value = response.data.data.results;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดผลการประเมินได้');
    }
    finally {
        loading.value = false;
    }
};

onMounted(getResults);
</script>

<template>
    <div class="space-y-6">
        <div>
            <h1 class="page-title">ผลการประเมินของฉัน</h1>
            <p class="page-subtitle">ผลคะแนนจากผู้ประเมินที่ได้รับการอนุมัติแล้ว</p>
        </div>

        <div v-if="message" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button v-if="error" type="button" class="font-medium underline" @click="getResults">ลองใหม่</button>
        </div>

        <Loading v-if="loading" text="กำลังโหลดผลการประเมิน..." />

        <template v-else>
            <div class="grid gap-4 sm:grid-cols-3">
                <div class="card p-5">
                    <p class="text-sm text-slate-500">รอบที่มีผลอนุมัติ</p>
                    <p class="mt-2 text-3xl font-semibold text-slate-900">{{ results.length }}</p>
                </div>

                <div class="card p-5">
                    <p class="text-sm text-slate-500">คะแนนเฉลี่ยทุกครั้ง</p>
                    <p class="mt-2 text-3xl font-semibold text-blue-600">{{ averageScore }}</p>
                </div>

                <div class="card p-5">
                    <p class="text-sm text-slate-500">คะแนนสูงสุด</p>
                    <p class="mt-2 text-3xl font-semibold text-emerald-600">{{ bestScore }}</p>
                </div>
            </div>

            <div v-if="results.length" class="space-y-4">
                <div v-for="result in results" :key="result.round_id" class="card card-pad">
                    <div class="flex flex-wrap items-start justify-between gap-4">
                        <div class="flex items-start gap-3">
                            <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                <Icon name="award" class="h-5 w-5" />
                            </div>
                            <div>
                                <h2 class="font-semibold text-slate-900">{{ result.round_title }}</h2>
                                <p class="mt-1 text-sm text-slate-500">
                                    คะแนนเฉลี่ยจากผู้ประเมิน {{ result.evaluator_count }} คน
                                </p>
                            </div>
                        </div>

                        <div class="text-right">
                            <p class="text-sm text-slate-500">คะแนนสุดท้าย</p>
                            <p class="text-3xl font-semibold text-slate-900">{{ formatScore(result.final_score) }}</p>
                            <p class="text-xs text-slate-400">จาก 100 คะแนน</p>
                        </div>
                    </div>

                    <div class="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                            class="h-full rounded-full bg-blue-600"
                            :style="{ width: `${Math.min(Number(result.final_score), 100)}%` }"
                        ></div>
                    </div>
                </div>
            </div>

            <div v-else class="card">
                <div class="empty-state">
                    <div class="empty-icon">
                        <Icon name="award" class="h-6 w-6" />
                    </div>
                    <p class="text-sm font-medium text-slate-700">ยังไม่มีผลการประเมิน</p>
                    <p class="mt-1 text-sm text-slate-500">
                        ผลจะแสดงเมื่อผู้ประเมินส่งแบบประเมินและประธานกรรมการอนุมัติแล้ว
                    </p>
                </div>
            </div>

            <div class="alert alert-info">
                <div class="flex items-start gap-2">
                    <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                    <span>
                        คะแนนสุดท้ายคำนวณโดยระบบจากแบบประเมินของผู้ประเมินที่ได้รับการอนุมัติแล้วเท่านั้น
                    </span>
                </div>
            </div>
        </template>
    </div>
</template>
