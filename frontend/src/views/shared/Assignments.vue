<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal.vue';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import Modal from '../../components/Modal.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { committeeLabels, getErrorMessage } from '../../utils';

const rounds = ref([]);
const users = ref([]);
const assignments = ref([]);

const roundFilter = ref('');
const statusFilter = ref('');
const search = ref('');

const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);
const error = ref(false);
const message = ref('');

const showModal = ref(false);
const deletingAssignment = ref(null);

const emptyForm = () => ({
    round_id: '',
    assessee_id: '',
    evaluator_id: '',
    committee_role: 'member'
});

const form = ref(emptyForm());

const assessees = computed(() => {
    return users.value.filter((user) => user.role === 'assessee');
});

const evaluators = computed(() => {
    return users.value.filter((user) => user.role === 'evaluator');
});

const filteredAssignments = computed(() => {
    const keyword = search.value.toLowerCase().trim();

    return assignments.value.filter((assignment) => {
        const matchRound = !roundFilter.value || String(assignment.round_id) === String(roundFilter.value);
        const matchStatus = !statusFilter.value || assignment.status === statusFilter.value;
        const matchKeyword = !keyword
            || (assignment.assessee_name || '').toLowerCase().includes(keyword)
            || (assignment.evaluator_name || '').toLowerCase().includes(keyword)
            || (assignment.round_title || '').toLowerCase().includes(keyword);

        return matchRound && matchStatus && matchKeyword;
    });
});

const loadData = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const [roundsResponse, usersResponse, assignmentsResponse] = await Promise.all([
            api.get('/rounds'),
            api.get('/users'),
            api.get('/assignments')
        ]);

        rounds.value = roundsResponse.data.data.rounds;
        users.value = usersResponse.data.data.users;
        assignments.value = assignmentsResponse.data.data.assignments;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดข้อมูลการมอบหมายได้');
    }
    finally {
        loading.value = false;
    }
};

const openCreate = () => {
    form.value = emptyForm();
    form.value.round_id = roundFilter.value || (rounds.value[0] ? rounds.value[0].id : '');
    form.value.assessee_id = assessees.value[0] ? assessees.value[0].id : '';
    form.value.evaluator_id = evaluators.value[0] ? evaluators.value[0].id : '';
    error.value = false;
    message.value = '';
    showModal.value = true;
};

const saveAssignment = async () => {
    if (!form.value.round_id || !form.value.assessee_id || !form.value.evaluator_id) {
        error.value = true;
        message.value = 'กรุณาเลือกรอบ ผู้รับการประเมิน และผู้ประเมินให้ครบ';
        return;
    }

    if (Number(form.value.assessee_id) === Number(form.value.evaluator_id)) {
        error.value = true;
        message.value = 'ผู้รับการประเมินและผู้ประเมินต้องไม่เป็นคนเดียวกัน';
        return;
    }

    try {
        saving.value = true;
        error.value = false;
        message.value = '';

        await api.post('/assignments', {
            round_id: form.value.round_id,
            assessee_id: form.value.assessee_id,
            evaluator_id: form.value.evaluator_id,
            committee_role: form.value.committee_role
        });

        showModal.value = false;

        await loadData();
        error.value = false;
        message.value = 'มอบหมายผู้ประเมินสำเร็จ พร้อมสร้างแบบประเมินให้อัตโนมัติ';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = err.response?.status === 409
            ? 'มีการมอบหมายผู้ประเมินคนนี้ให้ผู้รับการประเมินในรอบนี้แล้ว'
            : getErrorMessage(err, 'มอบหมายผู้ประเมินไม่สำเร็จ');
    }
    finally {
        saving.value = false;
    }
};

const askDelete = (assignment) => {
    deletingAssignment.value = assignment;
};

const deleteAssignment = async () => {
    if (!deletingAssignment.value) {
        return;
    }

    try {
        deleting.value = true;
        error.value = false;
        message.value = '';

        await api.delete(`/assignments/${deletingAssignment.value.id}`);
        deletingAssignment.value = null;

        await loadData();
        error.value = false;
        message.value = 'ลบการมอบหมายสำเร็จ';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        deletingAssignment.value = null;
        error.value = true;
        message.value = getErrorMessage(err, 'ลบการมอบหมายไม่สำเร็จ');
    }
    finally {
        deleting.value = false;
    }
};

onMounted(loadData);
</script>

<template>
    <div class="space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 class="page-title">การมอบหมายผู้ประเมิน</h1>
                <p class="page-subtitle">กำหนดผู้ประเมินให้ผู้รับการประเมินในแต่ละรอบ</p>
            </div>

            <button type="button" class="btn btn-primary" @click="openCreate">
                <Icon name="plus" class="h-4 w-4" />
                มอบหมายผู้ประเมิน
            </button>
        </div>

        <div v-if="message && !showModal" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button type="button" class="text-current/70 hover:text-current" @click="message = ''">
                <Icon name="close" class="h-4 w-4" />
            </button>
        </div>

        <div v-if="!assessees.length || !evaluators.length" class="alert alert-warning">
            <div class="flex items-start gap-2">
                <Icon name="warning" class="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                    ต้องมีบัญชีผู้รับการประเมิน (assessee) และผู้ประเมิน (evaluator) อย่างน้อยอย่างละ 1 คน
                    ก่อนจึงจะมอบหมายได้
                </span>
            </div>
        </div>

        <div class="card overflow-hidden">
            <div class="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center">
                <div class="relative flex-1">
                    <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input v-model="search" type="text" class="input pl-10" placeholder="ค้นหาชื่อผู้รับการประเมินหรือผู้ประเมิน..." />
                </div>

                <select v-model="roundFilter" class="input lg:w-60">
                    <option value="">ทุกรอบประเมิน</option>
                    <option v-for="round in rounds" :key="round.id" :value="String(round.id)">
                        {{ round.title }}
                    </option>
                </select>

                <select v-model="statusFilter" class="input lg:w-44">
                    <option value="">ทุกสถานะ</option>
                    <option value="pending">รอดำเนินการ</option>
                    <option value="submitted">ส่งแล้ว</option>
                </select>

                <span class="whitespace-nowrap text-sm text-slate-500">
                    ทั้งหมด {{ filteredAssignments.length }} รายการ
                </span>
            </div>

            <Loading v-if="loading" text="กำลังโหลดการมอบหมาย..." />

            <div v-else-if="filteredAssignments.length" class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-slate-50">
                        <tr>
                            <th class="table-th">ผู้รับการประเมิน</th>
                            <th class="table-th">ผู้ประเมิน</th>
                            <th class="table-th">รอบประเมิน</th>
                            <th class="table-th">บทบาทกรรมการ</th>
                            <th class="table-th">สถานะ</th>
                            <th class="table-th text-right">การจัดการ</th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-slate-100">
                        <tr v-for="assignment in filteredAssignments" :key="assignment.id" class="hover:bg-slate-50">
                            <td class="table-td">
                                <div class="flex items-center gap-3">
                                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                        {{ (assignment.assessee_name || 'U').charAt(0) }}
                                    </div>
                                    <span class="font-medium text-slate-800">{{ assignment.assessee_name }}</span>
                                </div>
                            </td>

                            <td class="table-td">{{ assignment.evaluator_name }}</td>
                            <td class="table-td">{{ assignment.round_title }}</td>

                            <td class="table-td">
                                <span
                                    class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium"
                                    :class="assignment.committee_role === 'chair' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'"
                                >
                                    {{ committeeLabels[assignment.committee_role] || assignment.committee_role }}
                                </span>
                            </td>

                            <td class="table-td">
                                <StatusBadge :status="assignment.status" />
                            </td>

                            <td class="table-td">
                                <div class="flex justify-end">
                                    <button
                                        type="button"
                                        class="btn btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
                                        title="ลบการมอบหมาย"
                                        @click="askDelete(assignment)"
                                    >
                                        <Icon name="trash" class="h-4 w-4" />
                                    </button>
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
                <p class="text-sm font-medium text-slate-700">ไม่พบการมอบหมาย</p>
                <p class="mt-1 text-sm text-slate-500">มอบหมายผู้ประเมินเพื่อเริ่มการประเมิน</p>
            </div>
        </div>

        <div class="alert alert-info">
            <div class="flex items-start gap-2">
                <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                    เมื่อมอบหมายแล้ว ระบบจะสร้างแบบประเมินของผู้ประเมินให้อัตโนมัติ
                    หากต้องการเปลี่ยนคู่ผู้ประเมิน ให้ลบรายการเดิมแล้วสร้างใหม่
                </span>
            </div>
        </div>

        <Modal :show="showModal" title="มอบหมายผู้ประเมิน" @close="showModal = false">
            <div v-if="message" class="alert mb-4" :class="error ? 'alert-error' : 'alert-success'">
                <span>{{ message }}</span>
            </div>

            <form id="assignment-form" class="space-y-4" @submit.prevent="saveAssignment">
                <div>
                    <label class="label" for="assignment_round">รอบประเมิน</label>
                    <select id="assignment_round" v-model="form.round_id" class="input" required>
                        <option value="" disabled>-- เลือกรอบประเมิน --</option>
                        <option v-for="round in rounds" :key="round.id" :value="round.id">
                            {{ round.title }}
                        </option>
                    </select>
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label class="label" for="assessee_id">ผู้รับการประเมิน</label>
                        <select id="assessee_id" v-model="form.assessee_id" class="input" required>
                            <option value="" disabled>-- เลือกผู้รับการประเมิน --</option>
                            <option v-for="user in assessees" :key="user.id" :value="user.id">
                                {{ user.full_name }} ({{ user.department }})
                            </option>
                        </select>
                    </div>

                    <div>
                        <label class="label" for="evaluator_id">ผู้ประเมิน</label>
                        <select id="evaluator_id" v-model="form.evaluator_id" class="input" required>
                            <option value="" disabled>-- เลือกผู้ประเมิน --</option>
                            <option v-for="user in evaluators" :key="user.id" :value="user.id">
                                {{ user.full_name }} ({{ user.department }})
                            </option>
                        </select>
                    </div>
                </div>

                <div>
                    <label class="label" for="committee_role">บทบาทในคณะกรรมการ</label>
                    <select id="committee_role" v-model="form.committee_role" class="input">
                        <option value="member">กรรมการ</option>
                        <option value="chair">ประธานกรรมการ</option>
                    </select>
                    <p class="mt-1 text-xs text-slate-400">
                        บทบาทนี้ใช้ระบุตำแหน่งในคณะกรรมการ ไม่ได้เปลี่ยนสิทธิ์การใช้งานระบบ
                    </p>
                </div>

                <div class="alert alert-info">
                    <span>ระบบจะสร้างแบบประเมินของผู้ประเมินให้ทันทีหลังบันทึก</span>
                </div>
            </form>

            <template #footer>
                <button type="button" class="btn btn-secondary" :disabled="saving" @click="showModal = false">ยกเลิก</button>
                <button type="submit" form="assignment-form" class="btn btn-primary" :disabled="saving">
                    {{ saving ? 'กำลังบันทึก...' : 'มอบหมาย' }}
                </button>
            </template>
        </Modal>

        <ConfirmModal
            :show="Boolean(deletingAssignment)"
            title="ลบการมอบหมาย"
            :message="deletingAssignment
                ? `ต้องการลบการมอบหมาย ${deletingAssignment.assessee_name} ให้ ${deletingAssignment.evaluator_name} หรือไม่? แบบประเมินและคะแนนของรายการนี้จะถูกลบตามไปด้วย`
                : ''"
            confirm-text="ลบการมอบหมาย"
            :loading="deleting"
            @confirm="deleteAssignment"
            @cancel="deletingAssignment = null"
        />
    </div>
</template>
