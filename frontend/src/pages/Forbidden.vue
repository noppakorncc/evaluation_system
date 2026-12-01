<template>
  <div class="card mx-auto max-w-xl p-8 text-center">
    <div
      class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-xl font-semibold text-rose-600"
    >
      403
    </div>

    <h2 class="mt-4 text-xl font-semibold text-slate-800">ไม่มีสิทธิ์เข้าถึงหน้านี้</h2>
    <p class="mt-2 text-sm text-slate-600">
      บัญชีของคุณไม่มีสิทธิ์ใช้งานเมนูนี้ กรุณากลับไปที่แดชบอร์ด
      หรือติดต่อผู้ดูแลระบบเพื่อขอสิทธิ์เพิ่มเติม
    </p>

    <div class="mt-6 flex justify-center gap-2">
      <RouterLink to="/dashboard" class="btn-primary">กลับแดชบอร์ด</RouterLink>
    </div>
  </div>
</template>

<script setup>
// แสดงเมื่อผู้ใช้พยายามเข้าหน้าที่ไม่ตรงกับ Role ของตนเอง
</script>

<style scoped>
/* หน้าแจ้งเตือนสิทธิ์ */
</style>
