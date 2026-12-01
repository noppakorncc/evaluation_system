<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal.vue';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import Modal from '../../components/Modal.vue';
import { getErrorMessage } from '../../utils';

const topics = ref([]);
const rounds = ref([]);
const roundFilter = ref('');
const search = ref('');

const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);
const error = ref(false);
const message = ref('');

const showModal = ref(false);
const editingId = ref(null);
const deletingTopic = ref(null);

const emptyForm = () => ({
    round_id: '',
    title: '',
    description: ''
});

const form = ref(emptyForm());

const roundOptions = computed(() => {
    return rounds.value.map((round) => ({
        ...round,
        status: Number(round.is_open) === 1 ? 'เปิดใช้งาน' : 'ปิดอยู่'
    }));
});

const filteredTopics = computed(() => {
    const keyword = search.value.toLowerCase().trim();

    return topics.value.filter((topic) => {
        const matchRound = !roundFilter.value || String(topic.round_id) === String(roundFilter.value);
        const matchKeyword = !keyword
            || (topic.title || '').toLowerCase().includes(keyword)
            || (topic.description || '').toLowerCase().includes(keyword);

        return matchRound && matchKeyword;
    });
});

const getRoundTitle = (roundId) => {
    const round = rounds.value.find((item) => item.id === roundId);
    return round ? round.title : '-';
};

const loadData = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const [topicsResponse, roundsResponse] = await Promise.all([
            api.get('/topics'),
            api.get('/rounds')
        ]);

        topics.value = topicsResponse.data.data.topics;
        rounds.value = roundsResponse.data.data.rounds;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดข้อมูลหัวข้อประเมินได้');
    }
    finally {
        loading.value = false;
    }
};

const openCreate = () => {
    editingId.value = null;
    form.value = emptyForm();
    form.value.round_id = roundFilter.value || (rounds.value[0] ? rounds.value[0].id : '');
    error.value = false;
    message.value = '';
    showModal.value = true;
};

const openEdit = (topic) => {
    editingId.value = topic.id;
    form.value = {
        round_id: topic.round_id,
        title: topic.title,
        description: topic.description || ''
    };
    error.value = false;
    message.value = '';
    showModal.value = true;
};

const saveTopic = async () => {
    if (!form.value.round_id || !form.value.title) {
        error.value = true;
        message.value = 'กรุณาเลือกรอบประเมินและกรอกชื่อหัวข้อ';
        return;
    }

    try {
        saving.value = true;
        error.value = false;
        message.value = '';

        if (editingId.value) {
            await api.put(`/topics/${editingId.value}`, {
                title: form.value.title,
                description: form.value.description
            });
        }
        else {
            await api.post('/topics', {
                round_id: form.value.round_id,
                title: form.value.title,
                description: form.value.description
            });
        }

        const successMessage = editingId.value ? 'แก้ไขหัวข้อประเมินสำเร็จ' : 'สร้างหัวข้อประเมินสำเร็จ';
        showModal.value = false;

        await loadData();
        error.value = false;
        message.value = successMessage;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'บันทึกหัวข้อประเมินไม่สำเร็จ');
    }
    finally {
        saving.value = false;
    }
};

const deleteTopic = async () => {
    if (!deletingTopic.value) {
        return;
    }

    try {
        deleting.value = true;
        error.value = false;
        message.value = '';

        await api.delete(`/topics/${deletingTopic.value.id}`);
        deletingTopic.value = null;

        await loadData();
        error.value = false;
        message.value = 'ลบหัวข้อประเมินสำเร็จ';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        deletingTopic.value = null;
        error.value = true;
        message.value = getErrorMessage(err, 'ลบหัวข้อประเมินไม่สำเร็จ');
    }
    finally {
        deleting.value = false;
    }
};

const askDelete = (topic) => {
    deletingTopic.value = topic;
};

onMounted(loadData);
</script>

<template>
    <div class="space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 class="page-title">หัวข้อประเมิน</h1>
                <p class="page-subtitle">กำหนดหัวข้อหลักของแต่ละรอบประเมิน</p>
            </div>

            <button type="button" class="btn btn-primary" @click="openCreate">
                <Icon name="plus" class="h-4 w-4" />
                สร้างหัวข้อประเมิน
            </button>
        </div>

        <div v-if="message && !showModal" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button type="button" class="text-current/70 hover:text-current" @click="message = ''">
                <Icon name="close" class="h-4 w-4" />
            </button>
        </div>

        <div v-if="!rounds.length" class="alert alert-warning">
            <div class="flex items-start gap-2">
                <Icon name="warning" class="mt-0.5 h-5 w-5 shrink-0" />
                <span>ยังไม่มีรอบประเมิน กรุณาสร้างรอบประเมินก่อนสร้างหัวข้อ</span>
            </div>
        </div>

        <div class="card overflow-hidden">
            <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
                <div class="relative flex-1">
                    <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input v-model="search" type="text" class="input pl-10" placeholder="ค้นหาชื่อหรือรายละเอียดหัวข้อ..." />
                </div>

                <select v-model="roundFilter" class="input sm:w-72">
                    <option value="">ทุกรอบประเมิน</option>
                    <option v-for="round in rounds" :key="round.id" :value="String(round.id)">
                        {{ round.title }}
                    </option>
                </select>

                <span class="whitespace-nowrap text-sm text-slate-500">
                    ทั้งหมด {{ filteredTopics.length }} หัวข้อ
                </span>
            </div>

            <Loading v-if="loading" text="กำลังโหลดหัวข้อประเมิน..." />

            <div v-else-if="filteredTopics.length" class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-slate-50">
                        <tr>
                            <th class="table-th">หัวข้อประเมิน</th>
                            <th class="table-th">รอบประเมิน</th>
                            <th class="table-th">รายละเอียด</th>
                            <th class="table-th text-right">การจัดการ</th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-slate-100">
                        <tr v-for="topic in filteredTopics" :key="topic.id" class="hover:bg-slate-50">
                            <td class="table-td">
                                <div class="flex items-center gap-3">
                                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                        <Icon name="folder" class="h-4 w-4" />
                                    </div>
                                    <span class="font-medium text-slate-800">{{ topic.title }}</span>
                                </div>
                            </td>

                            <td class="table-td">{{ getRoundTitle(topic.round_id) }}</td>

                            <td class="table-td max-w-md">
                                <span class="line-clamp-2 text-slate-500">{{ topic.description || '-' }}</span>
                            </td>

                            <td class="table-td">
                                <div class="flex justify-end gap-1">
                                    <button type="button" class="btn btn-ghost btn-sm" title="แก้ไข" @click="openEdit(topic)">
                                        <Icon name="edit" class="h-4 w-4" />
                                    </button>

                                    <button
                                        type="button"
                                        class="btn btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
                                        title="ลบ"
                                        @click="askDelete(topic)"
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
                    <Icon name="folder" class="h-6 w-6" />
                </div>
                <p class="text-sm font-medium text-slate-700">ไม่พบหัวข้อประเมิน</p>
                <p class="mt-1 text-sm text-slate-500">สร้างหัวข้อประเมินเพื่อใช้กำหนดตัวชี้วัด</p>
            </div>
        </div>

        <Modal :show="showModal" :title="editingId ? 'แก้ไขหัวข้อประเมิน' : 'สร้างหัวข้อประเมิน'" @close="showModal = false">
            <div v-if="message" class="alert mb-4" :class="error ? 'alert-error' : 'alert-success'">
                <span>{{ message }}</span>
            </div>

            <form id="topic-form" class="space-y-4" @submit.prevent="saveTopic">
                <div>
                    <label class="label" for="topic_round">รอบประเมิน</label>
                    <select id="topic_round" v-model="form.round_id" class="input" :disabled="Boolean(editingId)" required>
                        <option value="" disabled>-- เลือกรอบประเมิน --</option>
                        <option v-for="round in roundOptions" :key="round.id" :value="round.id">
                            {{ round.title }} ({{ round.status }})
                        </option>
                    </select>
                    <p v-if="editingId" class="mt-1 text-xs text-slate-400">ไม่สามารถย้ายหัวข้อไปรอบอื่นได้</p>
                </div>

                <div>
                    <label class="label" for="topic_title">ชื่อหัวข้อ</label>
                    <input
                        id="topic_title"
                        v-model.trim="form.title"
                        type="text"
                        class="input"
                        placeholder="เช่น ความรู้ความสามารถในงาน"
                        required
                    />
                </div>

                <div>
                    <label class="label" for="topic_description">รายละเอียด</label>
                    <textarea
                        id="topic_description"
                        v-model.trim="form.description"
                        class="input min-h-24"
                        placeholder="อธิบายรายละเอียดของหัวข้อประเมิน (ถ้ามี)"
                    ></textarea>
                </div>
            </form>

            <template #footer>
                <button type="button" class="btn btn-secondary" :disabled="saving" @click="showModal = false">ยกเลิก</button>
                <button type="submit" form="topic-form" class="btn btn-primary" :disabled="saving">
                    {{ saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล' }}
                </button>
            </template>
        </Modal>

        <ConfirmModal
            :show="Boolean(deletingTopic)"
            title="ลบหัวข้อประเมิน"
            :message="deletingTopic ? `ต้องการลบ ${deletingTopic.title} หรือไม่? ตัวชี้วัดและคะแนนที่เกี่ยวข้องจะถูกลบตามไปด้วย` : ''"
            confirm-text="ลบหัวข้อ"
            :loading="deleting"
            @confirm="deleteTopic"
            @cancel="deletingTopic = null"
        />
    </div>
</template>
