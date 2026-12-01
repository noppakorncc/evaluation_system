<template>
  <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center px-4">
    <div class="absolute inset-0 bg-slate-900/50" @click="handleCancel"></div>

    <div class="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
      <h3 class="text-lg font-semibold text-slate-800">{{ title }}</h3>
      <p class="mt-2 text-sm text-slate-600">{{ message }}</p>

      <div class="mt-6 flex justify-end gap-2">
        <button type="button" class="btn-secondary btn-sm" :disabled="isLoading" @click="handleCancel">
          {{ cancelText }}
        </button>
        <button
          type="button"
          class="btn-sm"
          :class="danger ? 'btn-danger' : 'btn-primary'"
          :disabled="isLoading"
          @click="$emit('confirm')"
        >
          {{ isLoading ? 'กำลังดำเนินการ...' : confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: 'ยืนยันการดำเนินการ',
  },
  message: {
    type: String,
    default: 'ต้องการดำเนินการต่อหรือไม่',
  },
  confirmText: {
    type: String,
    default: 'ยืนยัน',
  },
  cancelText: {
    type: String,
    default: 'ยกเลิก',
  },
  danger: {
    type: Boolean,
    default: true,
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['confirm', 'cancel'])

function handleCancel() {
  if (props.isLoading) {
    return
  }

  emit('cancel')
}
</script>

<style scoped>
/* Modal ยืนยันใช้สำหรับการลบหรืออนุมัติ */
</style>
