<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import api from '../../api';
import EvidenceList from '../../components/EvidenceList.vue';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import Modal from '../../components/Modal.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { formatDateTime, formatScore, getErrorMessage } from '../../utils';

const route = useRoute();

const approval = ref({});
const scores = ref([]);
const files = ref([]);

const loading = ref(false);
const approving = ref(false);
const returning = ref(false);
const error = ref(false);
const message = ref('');

const showApproveModal = ref(false);
const showReturnModal = ref(false);
const approveComment = ref('');
const returnComment = ref('');
const modalError = ref(false);
const modalMessage = ref('');

const canAct = computed(() => approval.value.status === 'submitted');

const topicGroups = computed(() => {
    const groups = [];

    scores.value.forEach((score) => {
        let group = groups.find((item) => item.topic_title === score.topic_title);

        if (!group) {
            group = {
                topic_title: score.topic_title,
                scores: []
            };
            groups.push(group);
        }

        group.scores.push(score);
    });

    return groups;
});

const loadData = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const [approvalResponse, assessmentResponse] = await Promise.all([
            api.get(`/approvals/${route.params.id}`),
            api.get(`/assessments/${route.params.id}`)
        ]);

        approval.value = approvalResponse.data.data.assessment;
        scores.value = approvalResponse.data.data.scores;
        files.value = assessmentResponse.data.data.files;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดรายละเอียดการอนุมัติได้');
    }
    finally {
        loading.value = false;
    }
};

const openApproveModal = () => {
    approveComment.value = '';
    modalError.value = false;
    modalMessage.value = '';
    showApproveModal.value = true;
};

const openReturnModal = () => {
    returnComment.value = '';
    modalError.value = false;
    modalMessage.value = '';
    showReturnModal.value = true;
};

const approveAssessment = async () => {
    try {
        approving.value = true;
        modalError.value = false;
        modalMessage.value = '';

        await api.post(`/approvals/${route.params.id}/approve`, {
            approver_comment: approveComment.value
        });

        showApproveModal.value = false;
        await loadData();

        error.value = false;
        message.value = 'อนุมัติผลการประเมินสำเร็จ';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        modalError.value = true;
        modalMessage.value = getErrorMessage(err, 'อนุมัติไม่สำเร็จ');
    }
    finally {
        approving.value = false;
    }
};

const returnAssessment = async () => {
    if (!returnComment.value.trim()) {
        modalError.value = true;
        modalMessage.value = 'กรุณาระบุเหตุผลที่ส่งกลับให้แก้ไข';
        return;
    }

    try {
        returning.value = true;
        modalError.value = false;
        modalMessage.value = '';

        await api.post(`/approvals/${route.params.id}/return`, {
            approver_comment: returnComment.value
        });

        showReturnModal.value = false;
        await loadData();

        error.value = false;
        message.value = 'ส่งกลับให้ผู้ประเมินแก้ไขสำเร็จ';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        modalError.value = true;
        modalMessage.value = getErrorMessage(err, 'ส่งกลับแก้ไขไม่สำเร็จ');
    }
    finally {
        returning.value = false;
    }
};

onMounted(loadData);
</script>

<template>
    <div class="space-y-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
                <RouterLink to="/approvals" class="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-600">
                    <Icon name="back" class="h-4 w-4" />
                    กลับไปรายการรออนุมัติ
                </RouterLink>

                <h1 class="page-title">ตรวจสอบผลการประเมิน</h1>
                <p class="page-subtitle">
                    {{ approval.assessee_name || '-' }} · {{ approval.round_title || '-' }}
                </p>
            </div>

            <StatusBadge v-if="approval.status" :status="approval.status" />
        </div>

        <div v-if="message" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button v-if="error" type="button" class="font-medium underline" @click="loadData">ลองใหม่</button>
            <button v-else type="button" class="text-current/70 hover:text-current" @click="message = ''">
                <Icon name="close" class="h-4 w-4" />
            </button>
        </div>

        <Loading v-if="loading" text="กำลังโหลดรายละเอียด..." />

        <template v-else-if="approval.id">
            <div v-if="!canAct" class="alert alert-info">
                <div class="flex items-start gap-2">
                    <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                        <p class="font-medium">
                            {{ approval.status === 'approved' ? 'ผลการประเมินนี้ได้รับการอนุมัติแล้ว' : 'ผลการประเมินนี้ถูกส่งกลับให้แก้ไขแล้ว' }}
                        </p>
                        <p v-if="approval.approver_comment" class="mt-1">ความเห็นผู้อนุมัติ: {{ approval.approver_comment }}</p>
                    </div>
                </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div class="card p-4">
                    <p class="text-xs text-slate-500">ผู้รับการประเมิน</p>
                    <p class="mt-1 font-medium text-slate-800">{{ approval.assessee_name }}</p>
                </div>

                <div class="card p-4">
                    <p class="text-xs text-slate-500">ผู้ประเมิน</p>
                    <p class="mt-1 font-medium text-slate-800">{{ approval.evaluator_name }}</p>
                </div>

                <div class="card p-4">
                    <p class="text-xs text-slate-500">วันที่ส่งผล</p>
                    <p class="mt-1 font-medium text-slate-800">{{ formatDateTime(approval.submitted_at) }}</p>
                </div>

                <div class="card p-4">
                    <p class="text-xs text-slate-500">คะแนนรวม</p>
                    <p class="mt-1 text-xl font-semibold text-blue-600">{{ formatScore(approval.total_score) }}</p>
                </div>
            </div>

            <div class="card overflow-hidden">
                <div class="border-b border-slate-200 p-5">
                    <h2 class="section-title">คะแนนรายตัวชี้วัด</h2>
                    <p class="mt-1 text-sm text-slate-500">ตรวจสอบคะแนน ความคิดเห็น และหลักฐานประกอบ</p>
                </div>

                <div class="space-y-6 p-4 sm:p-5">
                    <section v-for="(group, groupIndex) in topicGroups" :key="group.topic_title" class="overflow-hidden rounded-xl border border-slate-200">
                        <div class="flex items-center gap-3 bg-slate-50 px-4 py-3">
                            <span class="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                                {{ groupIndex + 1 }}
                            </span>
                            <h3 class="text-sm font-semibold text-slate-800">{{ group.topic_title }}</h3>
                        </div>

                        <div class="divide-y divide-slate-100">
                            <div v-for="score in group.scores" :key="score.indicator_title" class="p-4 sm:p-5">
                                <div class="flex flex-wrap items-start justify-between gap-3">
                                    <div class="min-w-0 flex-1">
                                        <h4 class="font-medium text-slate-900">{{ score.indicator_title }}</h4>
                                        <p class="mt-1 text-xs text-slate-500">
                                            น้ำหนัก {{ Number(score.weight).toFixed(2) }}% · คะแนนเต็ม {{ Number(score.max_score).toFixed(2) }}
                                        </p>
                                    </div>

                                    <div class="rounded-lg bg-blue-50 px-3 py-1.5 text-right">
                                        <p class="text-xs text-blue-600">คะแนน</p>
                                        <p class="text-lg font-semibold text-blue-700">
                                            {{ formatScore(score.score) }}
                                            <span class="text-xs font-normal text-blue-500">/ {{ Number(score.max_score).toFixed(2) }}</span>
                                        </p>
                                    </div>
                                </div>

                                <div class="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                                    <span class="font-medium text-slate-700">ความคิดเห็นผู้ประเมิน: </span>
                                    {{ score.comment || '-' }}
                                </div>
                            </div>
                        </div>
                    </section>

                    <div v-if="!scores.length" class="empty-state">
                        <div class="empty-icon">
                            <Icon name="target" class="h-6 w-6" />
                        </div>
                        <p class="text-sm font-medium text-slate-700">ไม่พบคะแนนรายตัวชี้วัด</p>
                    </div>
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
            </div>

            <div v-if="canAct" class="card card-pad">
                <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p class="text-sm font-medium text-slate-800">ตัดสินผลการประเมิน</p>
                        <p class="mt-1 text-xs text-slate-500">
                            อนุมัติเมื่อคะแนนและหลักฐานถูกต้อง หรือส่งกลับพร้อมเหตุผลเพื่อให้แก้ไข
                        </p>
                    </div>

                    <div class="flex flex-wrap gap-2">
                        <button type="button" class="btn btn-secondary" @click="openReturnModal">
                            <Icon name="back" class="h-4 w-4" />
                            ส่งกลับแก้ไข
                        </button>

                        <button type="button" class="btn btn-primary" @click="openApproveModal">
                            <Icon name="check" class="h-4 w-4" />
                            อนุมัติผลการประเมิน
                        </button>
                    </div>
                </div>
            </div>
        </template>

        <Modal :show="showApproveModal" title="อนุมัติผลการประเมิน" @close="showApproveModal = false">
            <div v-if="modalMessage" class="alert mb-4" :class="modalError ? 'alert-error' : 'alert-success'">
                <span>{{ modalMessage }}</span>
            </div>

            <div class="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                <p class="font-medium">ยืนยันการอนุมัติ</p>
                <p class="mt-1 leading-6">
                    ผลการประเมินนี้จะถูกนำไปคำนวณคะแนนสุดท้ายของผู้รับการประเมิน
                    และไม่สามารถย้อนกลับได้
                </p>
            </div>

            <div class="mt-4">
                <label class="label" for="approve_comment">ความเห็นผู้อนุมัติ (ถ้ามี)</label>
                <textarea
                    id="approve_comment"
                    v-model.trim="approveComment"
                    class="input min-h-24"
                    placeholder="ระบุความเห็นประกอบการอนุมัติ"
                ></textarea>
            </div>

            <template #footer>
                <button type="button" class="btn btn-secondary" :disabled="approving" @click="showApproveModal = false">ยกเลิก</button>
                <button type="button" class="btn btn-primary" :disabled="approving" @click="approveAssessment">
                    {{ approving ? 'กำลังอนุมัติ...' : 'ยืนยันอนุมัติ' }}
                </button>
            </template>
        </Modal>

        <Modal :show="showReturnModal" title="ส่งกลับให้แก้ไข" @close="showReturnModal = false">
            <div v-if="modalMessage" class="alert mb-4" :class="modalError ? 'alert-error' : 'alert-success'">
                <span>{{ modalMessage }}</span>
            </div>

            <div class="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                <p class="font-medium">แจ้งเหตุผลให้ผู้ประเมินแก้ไข</p>
                <p class="mt-1 leading-6">ผู้ประเมินจะสามารถแก้ไขคะแนนและส่งผลการประเมินอีกครั้ง</p>
            </div>

            <div class="mt-4">
                <label class="label" for="return_comment">เหตุผลที่ส่งกลับ <span class="text-red-500">*</span></label>
                <textarea
                    id="return_comment"
                    v-model.trim="returnComment"
                    class="input min-h-28"
                    placeholder="ระบุจุดที่ต้องแก้ไข เช่น หลักฐานไม่ครบ คะแนนไม่สอดคล้อง..."
                    required
                ></textarea>
            </div>

            <template #footer>
                <button type="button" class="btn btn-secondary" :disabled="returning" @click="showReturnModal = false">ยกเลิก</button>
                <button type="button" class="btn btn-danger" :disabled="returning" @click="returnAssessment">
                    {{ returning ? 'กำลังส่งกลับ...' : 'ยืนยันส่งกลับ' }}
                </button>
            </template>
        </Modal>
    </div>
</template>
