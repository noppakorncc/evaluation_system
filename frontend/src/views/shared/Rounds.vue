<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal.vue';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import Modal from '../../components/Modal.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { formatDate, getErrorMessage, roundStatus } from '../../utils';

const rounds = ref([]);
const search = ref('');
const statusFilter = ref('');

const loading = ref(false);
const saving = ref(false);
const changingStatus = ref(false);
const deleting = ref(false);
const error = ref(false);
const message = ref('');

const showModal = ref(false);
const editingId = ref(null);
const actionRound = ref(null);
const actionType = ref('open');
const deletingRound = ref(null);

const emptyForm = () => ({
    title: '',
    start_date: '',
    end_date: ''
});

const form = ref(emptyForm());

const filteredRounds = computed(() => {
    const keyword = search.value.toLowerCase().trim();

    return rounds.value.filter((round) => {
        const matchKeyword = !keyword || (round.title || '').toLowerCase().includes(keyword);
        const matchStatus = !statusFilter.value || roundStatus(round) === statusFilter.value;

        return matchKeyword && matchStatus;
    });
});

const getRounds = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const response = await api.get('/rounds');
        rounds.value = response.data.data.rounds;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดรอบประเมินได้');
    }
    finally {
        loading.value = false;
    }
};

const openCreate = () => {
    editingId.value = null;
    form.value = emptyForm();
    error.value = false;
    message.value = '';
    showModal.value = true;
};

const openEdit = (round) => {
    editingId.value = round.id;
    form.value = {
        title: round.title,
        start_date: round.start_date,
        end_date: round.end_date
    };
    error.value = false;
    message.value = '';
    showModal.value = true;
};

const saveRound = async () => {
    if (!form.value.title || !form.value.start_date || !form.value.end_date) {
        error.value = true;
        message.value = 'กรุณากรอกชื่อรอบและวันที่ให้ครบ';
        return;
    }

    if (form.value.start_date > form.value.end_date) {
        error.value = true;
        message.value = 'วันที่เริ่มต้นต้องไม่มากกว่าวันที่สิ้นสุด';
        return;
    }

    try {
        saving.value = true;
        error.value = false;
        message.value = '';

        const body = {
            title: form.value.title,
            start_date: form.value.start_date,
            end_date: form.value.end_date
        };

        if (editingId.value) {
            await api.put(`/rounds/${editingId.value}`, body);
        }
        else {
            await api.post('/rounds', body);
        }

        showModal.value = false;
        const successMessage = editingId.value ? 'แก้ไขรอบประเมินสำเร็จ' : 'สร้างรอบประเมินสำเร็จ';

        await getRounds();
        error.value = false;
        message.value = successMessage;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'บันทึกรอบประเมินไม่สำเร็จ');
    }
    finally {
        saving.value = false;
    }
};

const askToggle = (round) => {
    actionRound.value = round;
    actionType.value = Number(round.is_open) === 1 ? 'close' : 'open';
};

const confirmToggle = async () => {
    if (!actionRound.value) {
        return;
    }

    try {
        changingStatus.value = true;
        error.value = false;
        message.value = '';

        await api.patch(`/rounds/${actionRound.value.id}/open`, {
            is_open: actionType.value === 'open' ? 1 : 0
        });

        const successMessage = actionType.value === 'open' ? 'เปิดรอบประเมินสำเร็จ' : 'ปิดรอบประเมินสำเร็จ';
        actionRound.value = null;

        await getRounds();
        error.value = false;
        message.value = successMessage;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        actionRound.value = null;
        error.value = true;
        message.value = getErrorMessage(err, 'เปลี่ยนสถานะรอบประเมินไม่สำเร็จ');
    }
    finally {
        changingStatus.value = false;
    }
};

const askDelete = (round) => {
    deletingRound.value = round;
};

const deleteRound = async () => {
    if (!deletingRound.value) {
        return;
    }

    try {
        deleting.value = true;
        error.value = false;
        message.value = '';

        await api.delete(`/rounds/${deletingRound.value.id}`);
        deletingRound.value = null;

        await getRounds();
        error.value = false;
        message.value = 'ลบรอบประเมินสำเร็จ';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        deletingRound.value = null;
        error.value = true;
        message.value = getErrorMessage(err, 'ลบรอบประเมินไม่สำเร็จ');
    }
    finally {
        deleting.value = false;
    }
};

const canToggle = (round) => {
    const status = roundStatus(round);
    return status === 'open' || status === 'closed';
};

onMounted(getRounds);
</script>

<template>
    <div class="space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 class="page-title">รอบประเมิน</h1>
                <p class="page-subtitle">สร้างและจัดการรอบการประเมินบุคลากร</p>
            </div>

            <button type="button" class="btn btn-primary" @click="openCreate">
                <Icon name="plus" class="h-4 w-4" />
                สร้างรอบประเมิน
            </button>
        </div>

        <div v-if="message && !showModal" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button type="button" class="text-current/70 hover:text-current" @click="message = ''">
                <Icon name="close" class="h-4 w-4" />
            </button>
        </div>

        <div class="card overflow-hidden">
            <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
                <div class="relative flex-1">
                    <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input v-model="search" type="text" class="input pl-10" placeholder="ค้นหาชื่อรอบประเมิน..." />
                </div>

                <select v-model="statusFilter" class="input sm:w-48">
                    <option value="">ทุกสถานะ</option>
                    <option value="open">เปิดใช้งาน</option>
                    <option value="closed">ปิดอยู่</option>
                    <option value="upcoming">ยังไม่เริ่ม</option>
                    <option value="ended">สิ้นสุดแล้ว</option>
                </select>

                <span class="whitespace-nowrap text-sm text-slate-500">
                    ทั้งหมด {{ filteredRounds.length }} รอบ
                </span>
            </div>

            <Loading v-if="loading" text="กำลังโหลดรอบประเมิน..." />

            <div v-else-if="filteredRounds.length" class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-slate-50">
                        <tr>
                            <th class="table-th">ชื่อรอบประเมิน</th>
                            <th class="table-th">วันที่เริ่ม</th>
                            <th class="table-th">วันที่สิ้นสุด</th>
                            <th class="table-th">สถานะ</th>
                            <th class="table-th text-right">การจัดการ</th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-slate-100">
                        <tr v-for="round in filteredRounds" :key="round.id" class="hover:bg-slate-50">
                            <td class="table-td">
                                <div class="flex items-center gap-3">
                                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                        <Icon name="calendar" class="h-4 w-4" />
                                    </div>
                                    <span class="font-medium text-slate-800">{{ round.title }}</span>
                                </div>
                            </td>

                            <td class="table-td">{{ formatDate(round.start_date) }}</td>
                            <td class="table-td">{{ formatDate(round.end_date) }}</td>

                            <td class="table-td">
                                <StatusBadge :status="roundStatus(round)" />
                            </td>

                            <td class="table-td">
                                <div class="flex justify-end gap-1">
                                    <button
                                        type="button"
                                        class="btn btn-ghost btn-sm"
                                        title="แก้ไข"
                                        @click="openEdit(round)"
                                    >
                                        <Icon name="edit" class="h-4 w-4" />
                                    </button>

                                    <button
                                        type="button"
                                        class="btn btn-ghost btn-sm"
                                        :class="Number(round.is_open) === 1 ? 'text-amber-600 hover:bg-amber-50' : 'text-emerald-600 hover:bg-emerald-50'"
                                        :disabled="!canToggle(round)"
                                        :title="canToggle(round) ? (Number(round.is_open) === 1 ? 'ปิดรอบ' : 'เปิดรอบ') : 'เปิดได้เฉพาะช่วงวันที่ของรอบ'"
                                        @click="askToggle(round)"
                                    >
                                        <Icon :name="Number(round.is_open) === 1 ? 'lock' : 'check'" class="h-4 w-4" />
                                    </button>

                                    <button
                                        type="button"
                                        class="btn btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
                                        title="ลบ"
                                        @click="askDelete(round)"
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
                    <Icon name="calendar" class="h-6 w-6" />
                </div>
                <p class="text-sm font-medium text-slate-700">ไม่พบรอบประเมิน</p>
                <p class="mt-1 text-sm text-slate-500">สร้างรอบประเมินใหม่เพื่อเริ่มต้นใช้งาน</p>
            </div>
        </div>

        <div class="alert alert-info">
            <div class="flex items-start gap-2">
                <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                <span>การเปิดรอบต้องมีวันปัจจุบันอยู่ในช่วงวันที่ของรอบ มีตัวชี้วัดอย่างน้อย 1 ตัว และน้ำหนักตัวชี้วัดรวมกันเท่ากับ 100</span>
            </div>
        </div>

        <Modal :show="showModal" :title="editingId ? 'แก้ไขรอบประเมิน' : 'สร้างรอบประเมิน'" @close="showModal = false">
            <div v-if="message" class="alert mb-4" :class="error ? 'alert-error' : 'alert-success'">
                <span>{{ message }}</span>
            </div>

            <form id="round-form" class="space-y-4" @submit.prevent="saveRound">
                <div>
                    <label class="label" for="round_title">ชื่อรอบประเมิน</label>
                    <input
                        id="round_title"
                        v-model.trim="form.title"
                        type="text"
                        class="input"
                        placeholder="เช่น รอบประเมินประจำปี 2569"
                        required
                    />
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label class="label" for="start_date">วันที่เริ่มต้น</label>
                        <input id="start_date" v-model="form.start_date" type="date" class="input" required />
                    </div>

                    <div>
                        <label class="label" for="end_date">วันที่สิ้นสุด</label>
                        <input id="end_date" v-model="form.end_date" type="date" class="input" required />
                    </div>
                </div>
            </form>

            <template #footer>
                <button type="button" class="btn btn-secondary" :disabled="saving" @click="showModal = false">ยกเลิก</button>
                <button type="submit" form="round-form" class="btn btn-primary" :disabled="saving">
                    {{ saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล' }}
                </button>
            </template>
        </Modal>

        <ConfirmModal
            :show="Boolean(actionRound)"
            :title="actionType === 'open' ? 'เปิดรอบประเมิน' : 'ปิดรอบประเมิน'"
            :message="actionType === 'open'
                ? 'ระบบจะตรวจสอบว่าวันนี้อยู่ในช่วงวันที่ มีตัวชี้วัดอย่างน้อย 1 ตัว และน้ำหนักรวมเท่ากับ 100'
                : 'เมื่อปิดรอบแล้ว ผู้ใช้งานจะไม่สามารถดำเนินการประเมินในรอบนี้ได้'"
            :confirm-text="actionType === 'open' ? 'เปิดรอบ' : 'ปิดรอบ'"
            :danger="actionType === 'close'"
            :loading="changingStatus"
            @confirm="confirmToggle"
            @cancel="actionRound = null"
        />

        <ConfirmModal
            :show="Boolean(deletingRound)"
            title="ลบรอบประเมิน"
            :message="deletingRound ? `ต้องการลบ ${deletingRound.title} หรือไม่? หัวข้อ ตัวชี้วัด แบบประเมิน และคะแนนทั้งหมดในรอบนี้จะถูกลบตามไปด้วย` : ''"
            confirm-text="ลบรอบประเมิน"
            :loading="deleting"
            @confirm="deleteRound"
            @cancel="deletingRound = null"
        />
    </div>
</template>
