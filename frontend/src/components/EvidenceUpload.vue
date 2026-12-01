<script setup>
import { ref } from 'vue';
import api from '../api';
import Icon from './Icon.vue';
import { getErrorMessage, isSafeUrl } from '../utils';

const props = defineProps({
    assessmentId: {
        type: [Number, String],
        required: true
    },
    disabled: {
        type: Boolean,
        default: false
    }
});

const emit = defineEmits(['uploaded']);

const file = ref(null);
const evidenceUrl = ref('');
const fileInput = ref(null);
const uploading = ref(false);
const error = ref(false);
const message = ref('');

const resetMessages = () => {
    error.value = false;
    message.value = '';
};

const chooseFile = (event) => {
    resetMessages();
    file.value = event.target.files[0] || null;

    if (!file.value) {
        return;
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];

    if (!allowedTypes.includes(file.value.type)) {
        file.value = null;
        event.target.value = '';
        error.value = true;
        message.value = 'รองรับเฉพาะไฟล์ PDF, JPG, JPEG และ PNG';
        return;
    }

    if (file.value.size > 5 * 1024 * 1024) {
        file.value = null;
        event.target.value = '';
        error.value = true;
        message.value = 'ไฟล์ต้องมีขนาดไม่เกิน 5 MB';
        return;
    }
};

const uploadFile = async () => {
    if (!file.value) {
        error.value = true;
        message.value = 'กรุณาเลือกไฟล์ก่อนอัปโหลด';
        return;
    }

    const formData = new FormData();
    formData.append('assessment_id', props.assessmentId);
    formData.append('purpose', 'evidence');
    formData.append('file', file.value);

    await upload(formData, 'อัปโหลดหลักฐานสำเร็จ');
};

const uploadLink = async () => {
    if (!evidenceUrl.value) {
        error.value = true;
        message.value = 'กรุณากรอกลิงก์หลักฐาน';
        return;
    }

    if (!isSafeUrl(evidenceUrl.value)) {
        error.value = true;
        message.value = 'ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://';
        return;
    }

    const formData = new FormData();
    formData.append('assessment_id', props.assessmentId);
    formData.append('purpose', 'evidence');
    formData.append('evidence_url', evidenceUrl.value.trim());

    await upload(formData, 'แนบลิงก์หลักฐานสำเร็จ');
    evidenceUrl.value = '';
};

const upload = async (formData, successMessage) => {
    try {
        uploading.value = true;
        resetMessages();

        await api.post('/upload', formData);

        file.value = null;

        if (fileInput.value) {
            fileInput.value.value = '';
        }

        message.value = successMessage;
        emit('uploaded');
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'อัปโหลดหลักฐานไม่สำเร็จ');
    }
    finally {
        uploading.value = false;
    }
};
</script>

<template>
    <div v-if="!disabled">
        <div class="flex items-center gap-2">
            <Icon name="upload" class="h-4 w-4 text-slate-400" />
            <h3 class="text-sm font-semibold text-slate-800">เพิ่มหลักฐานประกอบ</h3>
        </div>

        <p class="mt-1 text-xs text-slate-500">รองรับ PDF, JPG, JPEG, PNG ขนาดไม่เกิน 5 MB</p>

        <div v-if="message" class="alert mt-3" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
        </div>

        <div class="mt-3 space-y-3">
            <div class="flex flex-col gap-2 sm:flex-row">
                <input
                    ref="fileInput"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    class="input file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700"
                    :disabled="uploading"
                    @change="chooseFile"
                />

                <button type="button" class="btn btn-secondary shrink-0" :disabled="uploading || !file" @click="uploadFile">
                    {{ uploading ? 'กำลังอัปโหลด...' : 'อัปโหลดไฟล์' }}
                </button>
            </div>

            <div class="flex flex-col gap-2 sm:flex-row">
                <input
                    v-model.trim="evidenceUrl"
                    type="url"
                    class="input"
                    placeholder="หรือแนบลิงก์หลักฐาน https://..."
                    :disabled="uploading"
                />

                <button type="button" class="btn btn-secondary shrink-0" :disabled="uploading || !evidenceUrl" @click="uploadLink">
                    แนบลิงก์
                </button>
            </div>
        </div>

        <p class="mt-2 text-xs text-slate-400">หมายเหตุ: ระบบยังไม่มีฟังก์ชันลบหรือแทนที่หลักฐานที่แนบแล้ว</p>
    </div>

    <div v-else class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
        แบบประเมินนี้ถูกส่งแล้ว จึงไม่สามารถเพิ่มหลักฐานได้
    </div>
</template>
