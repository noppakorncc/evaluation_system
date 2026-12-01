<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal.vue';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { formatDate, formatDateTime, formatScore, getErrorMessage } from '../../utils';

const router = useRouter();

const assessments = ref([]);
const rounds = ref([]);
const loading = ref(false);
const creating = ref(false);
const error = ref(false);
const message = ref('');
const selectedRound = ref(null);

const assessmentRoundIds = computed(() => {
    return assessments.value.map((assessment) => assessment.round_id);
});

const availableRounds = computed(() => {
    return rounds.value.filter((round) => {
        return Number(round.is_open) === 1 && !assessmentRoundIds.value.includes(round.id);
    });
});

const loadData = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const [assessmentsResponse, roundsResponse] = await Promise.all([
            api.get('/assessments/self'),
            api.get('/rounds')
        ]);

        assessments.value = assessmentsResponse.data.data.assessments;
        rounds.value = roundsResponse.data.data.rounds;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดข้อมูลแบบประเมินตนเองได้');
    }
    finally {
        loading.value = false;
    }
};

const startAssessment = async () => {
    if (!selectedRound.value) {
        return;
    }

    try {
        creating.value = true;
        error.value = false;
        message.value = '';

        const response = await api.post('/assessments/self', {
            round_id: selectedRound.value.id
        });

        const assessmentId = response.data.data.assessment.id;
        selectedRound.value = null;
        router.push(`/self-assessments/${assessmentId}`);
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);

        const existingId = err.response?.data?.data?.assessment_id;

        if (err.response?.status === 409 && existingId) {
            selectedRound.value = null;
            router.push(`/self-assessments/${existingId}`);
            return;
        }

        error.value = true;
        message.value = getErrorMessage(err, 'เริ่มแบบประเมินไม่สำเร็จ');
        selectedRound.value = null;
    }
    finally {
        creating.value = false;
    }
};

onMounted(loadData);
</script>

<template>
    <div class="space-y-6">
        <div>
            <h1 class="page-title">ประเมินตนเอง</h1>
            <p class="page-subtitle">ทำแบบประเมินตนเองในรอบที่เปิดใช้งาน และติดตามสถานะการส่ง</p>
        </div>

        <div v-if="message" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button v-if="error" type="button" class="font-medium underline" @click="loadData">ลองใหม่</button>
            <button v-else type="button" class="text-current/70 hover:text-current" @click="message = ''">
                <Icon name="close" class="h-4 w-4" />
            </button>
        </div>

        <Loading v-if="loading" text="กำลังโหลดแบบประเมิน..." />

        <template v-else>
            <div class="card card-pad">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 class="section-title">รอบที่พร้อมให้ประเมิน</h2>
                        <p class="mt-1 text-sm text-slate-500">เริ่มทำแบบประเมินตนเองได้เมื่อรอบเปิดใช้งาน</p>
                    </div>

                    <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        {{ availableRounds.length }} รอบ
                    </span>
                </div>

                <div v-if="availableRounds.length" class="mt-5 grid gap-3 md:grid-cols-2">
                    <div
                        v-for="round in availableRounds"
                        :key="round.id"
                        class="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
                    >
                        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
                            <Icon name="calendar" class="h-5 w-5" />
                        </div>

                        <div class="min-w-0 flex-1">
                            <p class="truncate font-medium text-slate-800">{{ round.title }}</p>
                            <p class="mt-0.5 text-xs text-slate-500">
                                {{ formatDate(round.start_date) }} – {{ formatDate(round.end_date) }}
                            </p>
                        </div>

                        <button type="button" class="btn btn-primary btn-sm" @click="selectedRound = round">
                            เริ่มประเมิน
                        </button>
                    </div>
                </div>

                <div v-else class="empty-state">
                    <div class="empty-icon">
                        <Icon name="calendar" class="h-6 w-6" />
                    </div>
                    <p class="text-sm font-medium text-slate-700">ยังไม่มีรอบที่พร้อมประเมิน</p>
                    <p class="mt-1 text-sm text-slate-500">
                        ต้องมีรอบที่เปิดใช้งานและคุณยังไม่มีแบบประเมินในรอบนั้น
                    </p>
                </div>
            </div>

            <div class="card overflow-hidden">
                <div class="flex items-center justify-between border-b border-slate-200 p-4">
                    <div>
                        <h2 class="section-title">แบบประเมินของฉัน</h2>
                        <p class="mt-1 text-sm text-slate-500">รายการแบบประเมินตนเองทั้งหมด</p>
                    </div>

                    <span class="text-sm text-slate-500">{{ assessments.length }} รายการ</span>
                </div>

                <div v-if="assessments.length" class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-slate-50">
                            <tr>
                                <th class="table-th">รอบประเมิน</th>
                                <th class="table-th">สถานะ</th>
                                <th class="table-th">คะแนนรวม</th>
                                <th class="table-th">วันที่ส่ง</th>
                                <th class="table-th text-right">การจัดการ</th>
                            </tr>
                        </thead>

                        <tbody class="divide-y divide-slate-100">
                            <tr v-for="assessment in assessments" :key="assessment.id" class="hover:bg-slate-50">
                                <td class="table-td">
                                    <div class="flex items-center gap-3">
                                        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                            <Icon name="clipboard" class="h-4 w-4" />
                                        </div>
                                        <span class="font-medium text-slate-800">{{ assessment.round_title }}</span>
                                    </div>
                                </td>

                                <td class="table-td">
                                    <StatusBadge :status="assessment.status" />
                                </td>

                                <td class="table-td">
                                    <span class="font-medium text-slate-800">{{ formatScore(assessment.total_score) }}</span>
                                </td>

                                <td class="table-td">{{ assessment.submitted_at ? formatDateTime(assessment.submitted_at) : '-' }}</td>

                                <td class="table-td">
                                    <div class="flex justify-end">
                                        <RouterLink :to="`/self-assessments/${assessment.id}`" class="btn btn-secondary btn-sm">
                                            <Icon :name="assessment.status === 'draft' || assessment.status === 'returned' ? 'edit' : 'eye'" class="h-4 w-4" />
                                            {{ assessment.status === 'draft' || assessment.status === 'returned' ? 'ทำต่อ' : 'ดูรายละเอียด' }}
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
                    <p class="text-sm font-medium text-slate-700">ยังไม่มีแบบประเมินตนเอง</p>
                    <p class="mt-1 text-sm text-slate-500">เริ่มประเมินจากรอบที่เปิดใช้งานด้านบน</p>
                </div>
            </div>

            <div class="alert alert-info">
                <div class="flex items-start gap-2">
                    <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                    <span>
                        บันทึกฉบับร่างได้ตลอดเวลา แต่การส่งแบบประเมินจะทำได้เมื่อให้คะแนนครบทุกตัวชี้วัดแล้ว
                        และไม่สามารถแก้ไขได้หลังส่ง
                    </span>
                </div>
            </div>
        </template>

        <ConfirmModal
            :show="Boolean(selectedRound)"
            title="เริ่มประเมินตนเอง"
            :message="selectedRound ? `ต้องการเริ่มแบบประเมินในรอบ “${selectedRound.title}” หรือไม่?` : ''"
            confirm-text="เริ่มประเมิน"
            :danger="false"
            :loading="creating"
            @confirm="startAssessment"
            @cancel="selectedRound = null"
        />
    </div>
</template>
