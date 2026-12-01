<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal.vue';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import Modal from '../../components/Modal.vue';
import { getErrorMessage, scaleLabels } from '../../utils';

const rounds = ref([]);
const topics = ref([]);
const indicators = ref([]);

const roundFilter = ref('');
const topicFilter = ref('');
const search = ref('');

const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);
const error = ref(false);
const message = ref('');

const showModal = ref(false);
const editingId = ref(null);
const deletingIndicator = ref(null);

const emptyForm = () => ({
    topic_id: '',
    title: '',
    description: '',
    scale_type: 'score',
    max_score: 5,
    weight: 0,
    level1_desc: '',
    level2_desc: '',
    level3_desc: '',
    level4_desc: '',
    required_evidence: ''
});

const form = ref(emptyForm());

const scaleColors = {
    score: 'bg-blue-50 text-blue-700',
    scale4: 'bg-indigo-50 text-indigo-700',
    yes_no: 'bg-emerald-50 text-emerald-700'
};

const topicMap = computed(() => {
    const map = {};
    topics.value.forEach((topic) => {
        map[topic.id] = topic;
    });
    return map;
});

const roundMap = computed(() => {
    const map = {};
    rounds.value.forEach((round) => {
        map[round.id] = round;
    });
    return map;
});

const topicsOfSelectedRound = computed(() => {
    if (!roundFilter.value) {
        return topics.value;
    }

    return topics.value.filter((topic) => String(topic.round_id) === String(roundFilter.value));
});

const filteredTopics = computed(() => {
    return topicsOfSelectedRound.value.filter((topic) => {
        return !topicFilter.value || String(topic.id) === String(topicFilter.value);
    });
});

const filteredIndicators = computed(() => {
    const topicIds = filteredTopics.value.map((topic) => topic.id);
    const keyword = search.value.toLowerCase().trim();

    return indicators.value.filter((indicator) => {
        const inTopic = topicIds.includes(indicator.topic_id);
        const matchKeyword = !keyword
            || (indicator.title || '').toLowerCase().includes(keyword)
            || (indicator.description || '').toLowerCase().includes(keyword);

        return inTopic && matchKeyword;
    });
});

const formTopics = computed(() => {
    if (!form.value.round_id) {
        return topics.value;
    }

    return topics.value.filter((topic) => String(topic.round_id) === String(form.value.round_id));
});

const formRoundId = ref('');

const selectedRoundWeight = computed(() => {
    if (!roundFilter.value) {
        return null;
    }

    const selectedTopicIds = topics.value
        .filter((topic) => String(topic.round_id) === String(roundFilter.value))
        .map((topic) => topic.id);

    return indicators.value
        .filter((indicator) => selectedTopicIds.includes(indicator.topic_id))
        .reduce((total, indicator) => total + Number(indicator.weight), 0);
});

const weightIsComplete = computed(() => {
    return selectedRoundWeight.value !== null && Math.abs(selectedRoundWeight.value - 100) < 0.001;
});

const getTopicTitle = (topicId) => {
    return topicMap.value[topicId]?.title || '-';
};

const getRoundTitleByTopic = (topicId) => {
    const topic = topicMap.value[topicId];

    if (!topic) {
        return '-';
    }

    return roundMap.value[topic.round_id]?.title || '-';
};

watch(roundFilter, () => {
    topicFilter.value = '';
});

const loadData = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const [roundsResponse, topicsResponse, indicatorsResponse] = await Promise.all([
            api.get('/rounds'),
            api.get('/topics'),
            api.get('/indicators')
        ]);

        rounds.value = roundsResponse.data.data.rounds;
        topics.value = topicsResponse.data.data.topics;
        indicators.value = indicatorsResponse.data.data.indicators;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดข้อมูลตัวชี้วัดได้');
    }
    finally {
        loading.value = false;
    }
};

const openCreate = () => {
    editingId.value = null;
    form.value = emptyForm();
    formRoundId.value = roundFilter.value || (rounds.value[0] ? String(rounds.value[0].id) : '');
    topicFilter.value = '';

    const firstTopic = topics.value.find((topic) => String(topic.round_id) === String(formRoundId.value));
    form.value.topic_id = firstTopic ? firstTopic.id : '';

    error.value = false;
    message.value = '';
    showModal.value = true;
};

const openEdit = (indicator) => {
    editingId.value = indicator.id;
    form.value = {
        topic_id: indicator.topic_id,
        title: indicator.title,
        description: indicator.description || '',
        scale_type: indicator.scale_type,
        max_score: Number(indicator.max_score),
        weight: Number(indicator.weight),
        level1_desc: indicator.level1_desc || '',
        level2_desc: indicator.level2_desc || '',
        level3_desc: indicator.level3_desc || '',
        level4_desc: indicator.level4_desc || '',
        required_evidence: indicator.required_evidence || ''
    };
    formRoundId.value = String(topicMap.value[indicator.topic_id]?.round_id || '');
    error.value = false;
    message.value = '';
    showModal.value = true;
};

const changeFormRound = () => {
    const firstTopic = topics.value.find((topic) => String(topic.round_id) === String(formRoundId.value));
    form.value.topic_id = firstTopic ? firstTopic.id : '';
};

const changeScaleType = () => {
    if (form.value.scale_type === 'scale4') {
        form.value.max_score = 4;
    }
    else if (form.value.scale_type === 'yes_no') {
        form.value.max_score = 1;
    }
    else {
        form.value.max_score = 5;
    }
};

const saveIndicator = async () => {
    if (!form.value.topic_id || !form.value.title) {
        error.value = true;
        message.value = 'กรุณาเลือกหัวข้อและกรอกชื่อตัวชี้วัด';
        return;
    }

    if (Number(form.value.max_score) <= 0) {
        error.value = true;
        message.value = 'คะแนนเต็มต้องมากกว่า 0';
        return;
    }

    if (Number(form.value.weight) < 0 || Number(form.value.weight) > 100) {
        error.value = true;
        message.value = 'น้ำหนักต้องอยู่ระหว่าง 0 ถึง 100';
        return;
    }

    if (form.value.scale_type === 'scale4' && Number(form.value.max_score) !== 4) {
        error.value = true;
        message.value = 'ตัวชี้วัดแบบสเกล 1–4 ต้องมีคะแนนเต็ม 4';
        return;
    }

    if (form.value.scale_type === 'yes_no' && Number(form.value.max_score) !== 1) {
        error.value = true;
        message.value = 'ตัวชี้วัดแบบมี/ไม่มี ต้องมีคะแนนเต็ม 1';
        return;
    }

    const levels = form.value.scale_type === 'scale4'
        ? {
            level1_desc: form.value.level1_desc,
            level2_desc: form.value.level2_desc,
            level3_desc: form.value.level3_desc,
            level4_desc: form.value.level4_desc
        }
        : {
            level1_desc: '',
            level2_desc: '',
            level3_desc: '',
            level4_desc: ''
        };

    const body = {
        title: form.value.title,
        description: form.value.description,
        max_score: Number(form.value.max_score),
        weight: Number(form.value.weight),
        scale_type: form.value.scale_type,
        required_evidence: form.value.required_evidence,
        ...levels
    };

    try {
        saving.value = true;
        error.value = false;
        message.value = '';

        if (editingId.value) {
            await api.put(`/indicators/${editingId.value}`, body);
        }
        else {
            await api.post('/indicators', {
                topic_id: form.value.topic_id,
                ...body
            });
        }

        const successMessage = editingId.value ? 'แก้ไขตัวชี้วัดสำเร็จ' : 'สร้างตัวชี้วัดสำเร็จ';
        showModal.value = false;

        await loadData();
        error.value = false;
        message.value = successMessage;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'บันทึกตัวชี้วัดไม่สำเร็จ');
    }
    finally {
        saving.value = false;
    }
};

const askDelete = (indicator) => {
    deletingIndicator.value = indicator;
};

const deleteIndicator = async () => {
    if (!deletingIndicator.value) {
        return;
    }

    try {
        deleting.value = true;
        error.value = false;
        message.value = '';

        await api.delete(`/indicators/${deletingIndicator.value.id}`);
        deletingIndicator.value = null;

        await loadData();
        error.value = false;
        message.value = 'ลบตัวชี้วัดสำเร็จ';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        deletingIndicator.value = null;
        error.value = true;
        message.value = getErrorMessage(err, 'ลบตัวชี้วัดไม่สำเร็จ');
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
                <h1 class="page-title">ตัวชี้วัด</h1>
                <p class="page-subtitle">กำหนดตัวชี้วัด คะแนนเต็ม และน้ำหนักของแต่ละหัวข้อ</p>
            </div>

            <button type="button" class="btn btn-primary" @click="openCreate">
                <Icon name="plus" class="h-4 w-4" />
                สร้างตัวชี้วัด
            </button>
        </div>

        <div v-if="message && !showModal" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button type="button" class="text-current/70 hover:text-current" @click="message = ''">
                <Icon name="close" class="h-4 w-4" />
            </button>
        </div>

        <div v-if="!topics.length" class="alert alert-warning">
            <div class="flex items-start gap-2">
                <Icon name="warning" class="mt-0.5 h-5 w-5 shrink-0" />
                <span>ยังไม่มีหัวข้อประเมิน กรุณาสร้างหัวข้อประเมินก่อนสร้างตัวชี้วัด</span>
            </div>
        </div>

        <div v-if="selectedRoundWeight !== null" class="card p-5">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 class="section-title">น้ำหนักตัวชี้วัดของรอบที่เลือก</h2>
                    <p class="mt-1 text-sm text-slate-500">
                        ระบบกำหนดให้ผลรวมน้ำหนักของทุกตัวชี้วัดในรอบต้องเท่ากับ 100 ก่อนเปิดรอบ
                    </p>
                </div>

                <div class="text-right">
                    <p class="text-2xl font-semibold" :class="weightIsComplete ? 'text-emerald-600' : 'text-amber-600'">
                        {{ selectedRoundWeight.toFixed(2) }} / 100
                    </p>
                    <p class="text-xs" :class="weightIsComplete ? 'text-emerald-600' : 'text-amber-600'">
                        {{ weightIsComplete ? 'น้ำหนักครบถ้วน' : 'น้ำหนักยังไม่ครบ 100' }}
                    </p>
                </div>
            </div>

            <div class="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                    class="h-full rounded-full transition-all"
                    :class="weightIsComplete ? 'bg-emerald-500' : 'bg-amber-500'"
                    :style="{ width: `${Math.min(selectedRoundWeight, 100)}%` }"
                ></div>
            </div>
        </div>

        <div class="card overflow-hidden">
            <div class="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center">
                <div class="relative flex-1">
                    <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input v-model="search" type="text" class="input pl-10" placeholder="ค้นหาชื่อตัวชี้วัด..." />
                </div>

                <select v-model="roundFilter" class="input lg:w-64">
                    <option value="">ทุกรอบประเมิน</option>
                    <option v-for="round in rounds" :key="round.id" :value="String(round.id)">
                        {{ round.title }}
                    </option>
                </select>

                <select v-model="topicFilter" class="input lg:w-60">
                    <option value="">ทุกหัวข้อ</option>
                    <option v-for="topic in topicsOfSelectedRound" :key="topic.id" :value="String(topic.id)">
                        {{ topic.title }}
                    </option>
                </select>
            </div>

            <Loading v-if="loading" text="กำลังโหลดตัวชี้วัด..." />

            <div v-else-if="filteredIndicators.length" class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-slate-50">
                        <tr>
                            <th class="table-th">ตัวชี้วัด</th>
                            <th class="table-th">หัวข้อ / รอบ</th>
                            <th class="table-th">ประเภท</th>
                            <th class="table-th">คะแนนเต็ม</th>
                            <th class="table-th">น้ำหนัก</th>
                            <th class="table-th text-right">การจัดการ</th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-slate-100">
                        <tr v-for="indicator in filteredIndicators" :key="indicator.id" class="hover:bg-slate-50">
                            <td class="table-td">
                                <div class="flex items-start gap-3">
                                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                        <Icon name="target" class="h-4 w-4" />
                                    </div>
                                    <div class="min-w-0">
                                        <p class="font-medium text-slate-800">{{ indicator.title }}</p>
                                        <p v-if="indicator.description" class="mt-0.5 line-clamp-1 text-xs text-slate-500">
                                            {{ indicator.description }}
                                        </p>
                                    </div>
                                </div>
                            </td>

                            <td class="table-td">
                                <p class="text-slate-700">{{ getTopicTitle(indicator.topic_id) }}</p>
                                <p class="text-xs text-slate-500">{{ getRoundTitleByTopic(indicator.topic_id) }}</p>
                            </td>

                            <td class="table-td">
                                <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium" :class="scaleColors[indicator.scale_type]">
                                    {{ scaleLabels[indicator.scale_type] || indicator.scale_type }}
                                </span>
                            </td>

                            <td class="table-td">{{ Number(indicator.max_score).toFixed(2) }}</td>
                            <td class="table-td">
                                <span class="font-medium text-slate-800">{{ Number(indicator.weight).toFixed(2) }}</span>
                                <span class="text-xs text-slate-400"> %</span>
                            </td>

                            <td class="table-td">
                                <div class="flex justify-end gap-1">
                                    <button type="button" class="btn btn-ghost btn-sm" title="แก้ไข" @click="openEdit(indicator)">
                                        <Icon name="edit" class="h-4 w-4" />
                                    </button>

                                    <button
                                        type="button"
                                        class="btn btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
                                        title="ลบ"
                                        @click="askDelete(indicator)"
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
                    <Icon name="target" class="h-6 w-6" />
                </div>
                <p class="text-sm font-medium text-slate-700">ไม่พบตัวชี้วัด</p>
                <p class="mt-1 text-sm text-slate-500">สร้างตัวชี้วัดและกำหนดน้ำหนักให้ครบ 100</p>
            </div>
        </div>

        <Modal :show="showModal" :title="editingId ? 'แก้ไขตัวชี้วัด' : 'สร้างตัวชี้วัด'" width="max-w-2xl" @close="showModal = false">
            <div v-if="message" class="alert mb-4" :class="error ? 'alert-error' : 'alert-success'">
                <span>{{ message }}</span>
            </div>

            <form id="indicator-form" class="space-y-4" @submit.prevent="saveIndicator">
                <div class="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label class="label" for="indicator_round">รอบประเมิน</label>
                        <select v-model="formRoundId" class="input" :disabled="Boolean(editingId)" @change="changeFormRound">
                            <option v-for="round in rounds" :key="round.id" :value="String(round.id)">
                                {{ round.title }}
                            </option>
                        </select>
                    </div>

                    <div>
                        <label class="label" for="indicator_topic">หัวข้อประเมิน</label>
                        <select
                            id="indicator_topic"
                            v-model="form.topic_id"
                            class="input"
                            :disabled="Boolean(editingId)"
                            required
                        >
                            <option value="" disabled>-- เลือกหัวข้อ --</option>
                            <option v-for="topic in formTopics" :key="topic.id" :value="topic.id">
                                {{ topic.title }}
                            </option>
                        </select>
                        <p v-if="editingId" class="mt-1 text-xs text-slate-400">ไม่สามารถย้ายหัวข้อได้</p>
                    </div>
                </div>

                <div>
                    <label class="label" for="indicator_title">ชื่อตัวชี้วัด</label>
                    <input
                        id="indicator_title"
                        v-model.trim="form.title"
                        type="text"
                        class="input"
                        placeholder="เช่น ความถูกต้องของงาน"
                        required
                    />
                </div>

                <div>
                    <label class="label" for="indicator_description">รายละเอียด</label>
                    <textarea
                        id="indicator_description"
                        v-model.trim="form.description"
                        class="input min-h-20"
                        placeholder="อธิบายเกณฑ์การประเมิน (ถ้ามี)"
                    ></textarea>
                </div>

                <div class="grid gap-4 sm:grid-cols-3">
                    <div>
                        <label class="label" for="scale_type">ประเภทการให้คะแนน</label>
                        <select id="scale_type" v-model="form.scale_type" class="input" @change="changeScaleType">
                            <option value="score">ให้คะแนนอิสระ</option>
                            <option value="scale4">สเกล 1–4</option>
                            <option value="yes_no">มี / ไม่มี</option>
                        </select>
                    </div>

                    <div>
                        <label class="label" for="max_score">คะแนนเต็ม</label>
                        <input
                            id="max_score"
                            v-model.number="form.max_score"
                            type="number"
                            class="input"
                            min="0.01"
                            step="0.01"
                            :disabled="form.scale_type !== 'score'"
                            required
                        />
                    </div>

                    <div>
                        <label class="label" for="weight">น้ำหนัก (%)</label>
                        <input
                            id="weight"
                            v-model.number="form.weight"
                            type="number"
                            class="input"
                            min="0"
                            max="100"
                            step="0.01"
                            required
                        />
                    </div>
                </div>

                <div v-if="form.scale_type === 'scale4'" class="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p class="mb-3 text-sm font-medium text-slate-700">คำอธิบายระดับคะแนน</p>

                    <div class="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label class="label" for="level1_desc">ระดับ 1</label>
                            <input id="level1_desc" v-model.trim="form.level1_desc" type="text" class="input" placeholder="อธิบายระดับ 1" />
                        </div>
                        <div>
                            <label class="label" for="level2_desc">ระดับ 2</label>
                            <input id="level2_desc" v-model.trim="form.level2_desc" type="text" class="input" placeholder="อธิบายระดับ 2" />
                        </div>
                        <div>
                            <label class="label" for="level3_desc">ระดับ 3</label>
                            <input id="level3_desc" v-model.trim="form.level3_desc" type="text" class="input" placeholder="อธิบายระดับ 3" />
                        </div>
                        <div>
                            <label class="label" for="level4_desc">ระดับ 4</label>
                            <input id="level4_desc" v-model.trim="form.level4_desc" type="text" class="input" placeholder="อธิบายระดับ 4" />
                        </div>
                    </div>
                </div>

                <div v-if="form.scale_type === 'yes_no'" class="alert alert-info">
                    <span>ตัวชี้วัดแบบมี/ไม่มี: เลือก “มี” = 1 คะแนน และ “ไม่มี” = 0 คะแนน</span>
                </div>

                <div>
                    <label class="label" for="required_evidence">หลักฐานที่ต้องแนบ</label>
                    <textarea
                        id="required_evidence"
                        v-model.trim="form.required_evidence"
                        class="input min-h-20"
                        placeholder="ระบุหลักฐานประกอบที่ต้องการ (ถ้ามี)"
                    ></textarea>
                </div>
            </form>

            <template #footer>
                <button type="button" class="btn btn-secondary" :disabled="saving" @click="showModal = false">ยกเลิก</button>
                <button type="submit" form="indicator-form" class="btn btn-primary" :disabled="saving">
                    {{ saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล' }}
                </button>
            </template>
        </Modal>

        <ConfirmModal
            :show="Boolean(deletingIndicator)"
            title="ลบตัวชี้วัด"
            :message="deletingIndicator ? `ต้องการลบ ${deletingIndicator.title} หรือไม่? คะแนนที่เกี่ยวข้องจะถูกลบตามไปด้วย` : ''"
            confirm-text="ลบตัวชี้วัด"
            :loading="deleting"
            @confirm="deleteIndicator"
            @cancel="deletingIndicator = null"
        />
    </div>
</template>
