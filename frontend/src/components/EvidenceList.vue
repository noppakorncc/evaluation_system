<script setup>
import { ref } from 'vue';
import api from '../api';
import Icon from './Icon.vue';
import { formatFileSize, isSafeUrl } from '../utils';

defineProps({
    files: {
        type: Array,
        default: () => []
    }
});

const error = ref('');
const downloadingId = ref(null);

const downloadFile = async (file) => {
    try {
        error.value = '';
        downloadingId.value = file.id;

        const response = await api.get(`/upload/${file.id}`, {
            responseType: 'blob'
        });

        const url = URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.file_name || 'evidence';
        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = 'ไม่สามารถดาวน์โหลดไฟล์ได้';
    }
    finally {
        downloadingId.value = null;
    }
};
</script>

<template>
    <div>
        <div class="mb-3 flex items-center gap-2">
            <Icon name="file" class="h-4 w-4 text-slate-400" />
            <h3 class="text-sm font-semibold text-slate-800">หลักฐานประกอบ</h3>
        </div>

        <p v-if="error" class="mb-2 text-sm text-red-600">{{ error }}</p>

        <div v-if="files.length" class="space-y-2">
            <div
                v-for="file in files"
                :key="file.id"
                class="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
            >
                <Icon name="file" class="h-4 w-4 shrink-0 text-slate-400" />

                <span class="min-w-0 flex-1 truncate text-sm text-slate-700">
                    {{ file.file_name }}
                </span>

                <span
                    v-if="file.purpose === 'signature'"
                    class="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-600"
                >
                    ลายเซ็น
                </span>

                <span v-if="file.file_size" class="text-xs text-slate-400">
                    {{ formatFileSize(file.file_size) }}
                </span>

                <a
                    v-if="file.evidence_url && isSafeUrl(file.evidence_url)"
                    :href="file.evidence_url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-xs font-medium text-blue-600 hover:underline"
                >
                    เปิดลิงก์
                </a>

                <button
                    v-else-if="!file.evidence_url"
                    type="button"
                    class="text-xs font-medium text-blue-600 hover:underline disabled:opacity-50"
                    :disabled="downloadingId === file.id"
                    @click="downloadFile(file)"
                >
                    {{ downloadingId === file.id ? 'กำลังดาวน์โหลด...' : 'ดาวน์โหลด' }}
                </button>

                <span v-else class="text-xs text-slate-400">ลิงก์ไม่ถูกต้อง</span>
            </div>
        </div>

        <p v-else class="text-sm text-slate-500">ยังไม่มีหลักฐานแนบ</p>
    </div>
</template>
