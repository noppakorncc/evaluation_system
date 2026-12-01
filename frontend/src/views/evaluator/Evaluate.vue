<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal.vue';
import EvidenceList from '../../components/EvidenceList.vue';
import EvidenceUpload from '../../components/EvidenceUpload.vue';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import {
    formatDateTime,
    formatScore,
    getErrorMessage,
    getStoredUser
} from '../../utils';

const route = useRoute();
const user = getStoredUser();

const assessment = ref({});
const assignment = ref({});
const indicators = ref([]);
const files = ref([]);

const loading = ref(false);
const saving = ref(false);
const submitting = ref(false);
const error = ref(false);
const loadFailed = ref(false);
const message = ref('');
const showSubmitConfirm = ref(false);

const readOnly = computed(() => {
    return !['draft', 'returned'].includes(assessment.value.status);
});

const scoredCount = computed(() => {
    return indicators.value.filter((item) => isFilled(item.score)).length;
});

const topicGroups = computed(() => {
    const groups = [];

    indicators.value.forEach((indicator) => {
        let group = groups.find((item) => item.topic_title === indicator.topic_title);

        if (!group) {
            group = {
                topic_title: indicator.topic_title,
                indicators: []
            };
            groups.push(group);
        }

        group.indicators.push(indicator);
    });

    return groups;
});

function isFilled(value) {
    return value !== '' && value !== null && value !== undefined;
}

const loadData = async () => {
    try {
        loading.value = true;
        error.value = false;
        loadFailed.value = false;
        message.value = '';

        const [assessmentResponse, assignedResponse] = await Promise.all([
            api.get(`/assessments/${route.params.id}`),
            api.get('/assessments/assigned')
        ]);

        const data = assessmentResponse.data.data;
        assessment.value = data.assessment;
        files.value = data.files;
        assignment.value = assignedResponse.data.data.assessments.find((item) => item.id === Number(route.params.id)) || {};

        indicators.value = data.indicators.map((indicator) => {
            const savedScore = data.scores.find((score) => score.indicator_id === indicator.id);

            return {
                ...indicator,
                score: savedScore ? Number(savedScore.score) : '',
                comment: savedScore?.comment || ''
            };
        });
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        loadFailed.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดแบบประเมินได้');
    }
    finally {
        loading.value = false;
    }
};

const refreshFiles = async () => {
    try {
        const response = await api.get(`/assessments/${route.params.id}`);
        files.value = response.data.data.files;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
    }
};

const validateScores = (requireAll) => {
    for (const indicator of indicators.value) {
        if (!isFilled(indicator.score)) {
            if (requireAll) {
                return `กรุณาให้คะแนน “${indicator.title}”`;
            }

            continue;
        }

        const score = Number(indicator.score);

        if (Number.isNaN(score) || score < 0 || score > Number(indicator.max_score)) {
            return `คะแนนของ “${indicator.title}” ต้องอยู่ระหว่าง 0 ถึง ${Number(indicator.max_score)}`;
        }
    }

    return '';
};

const saveScores = async () => {
    const scoredItems = indicators.value.filter((indicator) => isFilled(indicator.score));

    for (const indicator of scoredItems) {
        await api.post(`/assessments/${route.params.id}/score`, {
            indicator_id: indicator.id,
            score: Number(indicator.score),
            comment: indicator.comment
        });
    }
};

const saveDraft = async () => {
    const validationMessage = validateScores(false);

    if (validationMessage) {
        error.value = true;
        message.value = validationMessage;
        return;
    }

    try {
        saving.value = true;
        error.value = false;
        message.value = '';

        await saveScores();

        message.value = scoredCount.value
            ? 'บันทึกคะแนนสำเร็จ'
            : 'ยังไม่มีคะแนนที่ต้องบันทึก';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'บันทึกคะแนนไม่สำเร็จ');
    }
    finally {
        saving.value = false;
    }
};

const openSubmitConfirm = () => {
    const validationMessage = validateScores(true);

    if (validationMessage) {
        error.value = true;
        message.value = validationMessage;
        return;
    }

    error.value = false;
    message.value = '';
    showSubmitConfirm.value = true;
};

const submitAssessment = async () => {
    try {
        submitting.value = true;
        error.value = false;
        message.value = '';

        await saveScores();
        await api.post(`/assessments/${route.params.id}/submit`);

        showSubmitConfirm.value = false;
        await loadData();

        error.value = false;
        message.value = 'ส่งผลการประเมินสำเร็จ';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        showSubmitConfirm.value = false;
        error.value = true;
        message.value = getErrorMessage(err, 'ส่งผลการประเมินไม่สำเร็จ');
    }
    finally {
        submitting.value = false;
    }
};

onMounted(loadData);
</script>

<template>
    <div class="space-y-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
                <RouterLink to="/assigned" class="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-600">
                    <Icon name="back" class="h-4 w-4" />
                    กลับไปงานที่ต้องประเมิน
                </RouterLink>

                <h1 class="page-title">ให้คะแนนผู้รับการประเมิน</h1>
                <p class="page-subtitle">
                    {{ assignment.assessee_name || '-' }} · {{ assignment.round_title || '-' }}
                </p>
            </div>

            <StatusBadge v-if="assessment.status" :status="assessment.status" />
        </div>

        <div v-if="message" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button v-if="loadFailed" type="button" class="font-medium underline" @click="loadData">ลองใหม่</button>
            <button v-else type="button" class="text-current/70 hover:text-current" @click="message = ''">
                <Icon name="close" class="h-4 w-4" />
            </button>
        </div>

        <Loading v-if="loading" text="กำลังโหลดแบบประเมิน..." />

        <template v-else-if="assessment.id">
            <div v-if="assessment.status === 'returned'" class="alert alert-warning">
                <div class="flex items-start gap-2">
                    <Icon name="warning" class="mt-0.5 h-5 w-5 shrink-0" />
                    <span>แบบประเมินนี้ถูกส่งกลับให้แก้ไข กรุณาตรวจสอบคะแนนและส่งผลการประเมินอีกครั้ง</span>
                </div>
            </div>

            <div v-if="readOnly" class="alert alert-info">
                <div class="flex items-start gap-2">
                    <Icon name="lock" class="mt-0.5 h-5 w-5 shrink-0" />
                    <span>แบบประเมินนี้ถูกส่งแล้ว จึงแสดงในโหมดอ่านอย่างเดียว</span>
                </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div class="card p-4">
                    <div class="flex items-center gap-3">
                        <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Icon name="user" class="h-4 w-4" />
                        </div>
                        <div class="min-w-0">
                            <p class="text-xs text-slate-500">ผู้รับการประเมิน</p>
                            <p class="truncate text-sm font-medium text-slate-800">{{ assignment.assessee_name || '-' }}</p>
                        </div>
                    </div>
                </div>

                <div class="card p-4">
                    <div class="flex items-center gap-3">
                        <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                            <Icon name="building" class="h-4 w-4" />
                        </div>
                        <div class="min-w-0">
                            <p class="text-xs text-slate-500">หน่วยงาน</p>
                            <p class="truncate text-sm font-medium text-slate-800">{{ assignment.assessee_department || '-' }}</p>
                        </div>
                    </div>
                </div>

                <div class="card p-4">
                    <div class="flex items-center gap-3">
                        <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                            <Icon name="target" class="h-4 w-4" />
                        </div>
                        <div>
                            <p class="text-xs text-slate-500">ความคืบหน้า</p>
                            <p class="text-sm font-medium text-slate-800">
                                {{ scoredCount }} / {{ indicators.length }} ตัวชี้วัด
                            </p>
                        </div>
                    </div>
                </div>

                <div class="card p-4">
                    <div class="flex items-center gap-3">
                        <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                            <Icon name="award" class="h-4 w-4" />
                        </div>
                        <div>
                            <p class="text-xs text-slate-500">คะแนนรวม</p>
                            <p class="text-sm font-medium text-slate-800">{{ formatScore(assessment.total_score) }}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div class="card card-pad">
                <div class="grid gap-4 sm:grid-cols-3">
                    <div>
                        <p class="text-xs text-slate-500">ผู้ประเมิน</p>
                        <p class="mt-1 text-sm font-medium text-slate-800">{{ user.full_name || '-' }}</p>
                    </div>

                    <div>
                        <p class="text-xs text-slate-500">จำนวนตัวชี้วัด</p>
                        <p class="mt-1 text-sm font-medium text-slate-800">{{ indicators.length }} ตัวชี้วัด</p>
                    </div>

                    <div>
                        <p class="text-xs text-slate-500">วันที่ส่งผล</p>
                        <p class="mt-1 text-sm font-medium text-slate-800">
                            {{ assessment.submitted_at ? formatDateTime(assessment.submitted_at) : '-' }}
                        </p>
                    </div>
                </div>
            </div>

            <div class="card overflow-hidden">
                <div class="border-b border-slate-200 p-5">
                    <h2 class="section-title">รายการตัวชี้วัด</h2>
                    <p class="mt-1 text-sm text-slate-500">ให้คะแนนตามเกณฑ์และบันทึกความคิดเห็นประกอบ</p>
                </div>

                <div class="space-y-6 p-4 sm:p-5">
                    <div v-if="!indicators.length" class="alert alert-warning">
                        <div class="flex items-start gap-2">
                            <Icon name="warning" class="mt-0.5 h-5 w-5 shrink-0" />
                            <span>รอบประเมินนี้ยังไม่มีตัวชี้วัด กรุณาติดต่อผู้ดูแลระบบ</span>
                        </div>
                    </div>

                    <section v-for="(group, groupIndex) in topicGroups" :key="group.topic_title" class="overflow-hidden rounded-xl border border-slate-200">
                        <div class="flex items-center gap-3 bg-slate-50 px-4 py-3">
                            <span class="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                                {{ groupIndex + 1 }}
                            </span>
                            <h3 class="text-sm font-semibold text-slate-800">{{ group.topic_title }}</h3>
                        </div>

                        <div class="divide-y divide-slate-100">
                            <div v-for="indicator in group.indicators" :key="indicator.id" class="p-4 sm:p-5">
                                <div class="flex flex-wrap items-start justify-between gap-2">
                                    <div class="min-w-0 flex-1">
                                        <h4 class="font-medium text-slate-900">{{ indicator.title }}</h4>
                                        <p v-if="indicator.description" class="mt-1 text-sm text-slate-500">
                                            {{ indicator.description }}
                                        </p>
                                    </div>

                                    <span class="whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                                        น้ำหนัก {{ Number(indicator.weight).toFixed(2) }}%
                                    </span>
                                </div>

                                <div class="mt-4 grid gap-4 lg:grid-cols-3">
                                    <div class="lg:col-span-1">
                                        <p class="label">คะแนน (เต็ม {{ Number(indicator.max_score).toFixed(2) }})</p>

                                        <div v-if="readOnly" class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                                            <span class="text-lg font-semibold text-slate-900">
                                                {{ isFilled(indicator.score) ? formatScore(indicator.score) : '-' }}
                                            </span>
                                            <span class="text-sm text-slate-500"> / {{ Number(indicator.max_score).toFixed(2) }}</span>
                                        </div>

                                        <template v-else>
                                            <select v-if="indicator.scale_type === 'scale4'" v-model.number="indicator.score" class="input">
                                                <option value="">-- เลือกระดับ --</option>
                                                <option v-for="level in 4" :key="level" :value="level">
                                                    ระดับ {{ level }} ({{ level }} คะแนน)
                                                </option>
                                            </select>

                                            <select v-else-if="indicator.scale_type === 'yes_no'" v-model.number="indicator.score" class="input">
                                                <option value="">-- เลือกผลการประเมิน --</option>
                                                <option :value="1">มี (1 คะแนน)</option>
                                                <option :value="0">ไม่มี (0 คะแนน)</option>
                                            </select>

                                            <input
                                                v-else
                                                v-model.number="indicator.score"
                                                type="number"
                                                class="input"
                                                min="0"
                                                :max="Number(indicator.max_score)"
                                                step="0.01"
                                                placeholder="กรอกคะแนน"
                                            />
                                        </template>

                                        <div v-if="indicator.scale_type === 'scale4'" class="mt-3 space-y-1.5">
                                            <div
                                                v-for="level in 4"
                                                :key="level"
                                                class="flex gap-2 text-xs text-slate-500"
                                            >
                                                <span class="font-medium text-slate-600">ระดับ {{ level }}:</span>
                                                <span>{{ indicator[`level${level}_desc`] || '-' }}</span>
                                            </div>
                                        </div>

                                        <p v-if="indicator.required_evidence" class="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                            หลักฐานที่ต้องแนบ: {{ indicator.required_evidence }}
                                        </p>
                                    </div>

                                    <div class="lg:col-span-2">
                                        <label class="label" :for="`evaluator_comment_${indicator.id}`">ความคิดเห็นของผู้ประเมิน</label>

                                        <textarea
                                            v-if="!readOnly"
                                            :id="`evaluator_comment_${indicator.id}`"
                                            v-model.trim="indicator.comment"
                                            class="input min-h-24"
                                            placeholder="ระบุเหตุผลประกอบการให้คะแนน (ถ้ามี)"
                                        ></textarea>

                                        <div v-else class="min-h-16 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                                            {{ indicator.comment || '-' }}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            <div class="card card-pad">
                <div class="flex items-center gap-2">
                    <Icon name="file" class="h-4 w-4 text-slate-400" />
                    <h2 class="section-title">หลักฐานประกอบ</h2>
                </div>

                <div class="mt-4">
                    <EvidenceList :files="files" />
                </div>

                <div class="mt-5 border-t border-slate-200 pt-5">
                    <EvidenceUpload
                        :assessment-id="assessment.id"
                        :disabled="readOnly"
                        @uploaded="refreshFiles"
                    />
                </div>
            </div>

            <div v-if="!readOnly" class="card card-pad">
                <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p class="text-sm font-medium text-slate-800">
                            ให้คะแนนแล้ว {{ scoredCount }} จาก {{ indicators.length }} ตัวชี้วัด
                        </p>
                        <p class="mt-1 text-xs text-slate-500">
                            บันทึกคะแนนบางส่วนได้ แต่การส่งต้องให้คะแนนครบทุกตัวชี้วัด
                        </p>
                    </div>

                    <div class="flex flex-wrap gap-2">
                        <button type="button" class="btn btn-secondary" :disabled="saving || submitting" @click="saveDraft">
                            {{ saving ? 'กำลังบันทึก...' : 'บันทึกคะแนน' }}
                        </button>

                        <button
                            type="button"
                            class="btn btn-primary"
                            :disabled="saving || submitting || !indicators.length"
                            @click="openSubmitConfirm"
                        >
                            <Icon name="send" class="h-4 w-4" />
                            ส่งผลการประเมิน
                        </button>
                    </div>
                </div>
            </div>

            <div v-else class="alert alert-info">
                <div class="flex items-start gap-2">
                    <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                        <p class="font-medium">สถานะ: {{ assessment.status === 'approved' ? 'อนุมัติแล้ว' : 'ส่งผลแล้ว' }}</p>
                        <p v-if="assessment.submitted_at" class="mt-1">ส่งเมื่อ {{ formatDateTime(assessment.submitted_at) }}</p>
                        <p class="mt-1">คะแนนรวมที่ระบบคำนวณได้: {{ formatScore(assessment.total_score) }}</p>
                    </div>
                </div>
            </div>
        </template>

        <ConfirmModal
            :show="showSubmitConfirm"
            title="ส่งผลการประเมิน"
            message="เมื่อส่งแล้วจะไม่สามารถแก้ไขคะแนนได้ จนกว่าประธานกรรมการจะส่งกลับให้แก้ไข ต้องการส่งผลการประเมินหรือไม่?"
            confirm-text="ยืนยันส่งผล"
            :danger="false"
            :loading="submitting"
            @confirm="submitAssessment"
            @cancel="showSubmitConfirm = false"
        />
    </div>
</template>
