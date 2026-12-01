<template>
  <div class="flex min-h-screen bg-slate-100">
    <!-- ฝั่งซ้ายแสดงชื่อระบบ -->
    <div class="hidden w-1/2 flex-col justify-between bg-[#0b1f3a] p-10 text-white lg:flex">
      <div class="flex items-center gap-3">
        <div class="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-600 font-bold">
          PE
        </div>
        <div>
          <p class="text-sm font-semibold">ระบบประเมินบุคลากร</p>
          <p class="text-xs text-slate-400">Personnel Evaluation System</p>
        </div>
      </div>

      <div>
        <h1 class="text-3xl font-semibold leading-snug">
          ประเมินผลบุคลากร<br />
          อย่างเป็นระบบ โปร่งใส ตรวจสอบได้
        </h1>
        <p class="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
          ระบบสารสนเทศสำหรับการประเมินตนเอง การประเมินโดยคณะกรรมการ
          การอนุมัติผล และรายงานผลการประเมินในที่เดียว
        </p>

        <div class="mt-8 grid grid-cols-2 gap-3 text-sm">
          <div class="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
            ประเมินตนเอง
          </div>
          <div class="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
            คณะกรรมการประเมิน
          </div>
          <div class="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
            อนุมัติผล
          </div>
          <div class="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
            รายงานผล
          </div>
        </div>
      </div>

      <p class="text-xs text-slate-500">© 2026 Personnel Evaluation System</p>
    </div>

    <!-- ฝั่งขวาเป็นฟอร์ม -->
    <div class="flex w-full items-center justify-center px-4 py-10 lg:w-1/2">
      <div class="w-full max-w-md">
        <div class="mb-6 flex items-center gap-3 lg:hidden">
          <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-700 font-bold text-white">
            PE
          </div>
          <div>
            <p class="text-sm font-semibold text-slate-800">ระบบประเมินบุคลากร</p>
            <p class="text-xs text-slate-500">Personnel Evaluation System</p>
          </div>
        </div>

        <slot />
      </div>
    </div>
  </div>
</template>

<script setup>
// Layout สำหรับหน้า Login และ Register
</script>

<style scoped>
/* Layout หน้าเข้าสู่ระบบ */
</style>
