<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../../api';
import Icon from '../../components/Icon.vue';
import { getErrorMessage } from '../../utils';

const router = useRouter();

const fullName = ref('');
const email = ref('');
const department = ref('');
const password = ref('');
const confirmPassword = ref('');
const showPassword = ref(false);

const loading = ref(false);
const error = ref(false);
const message = ref('');

const register = async () => {
    if (!fullName.value || !email.value || !department.value || !password.value || !confirmPassword.value) {
        error.value = true;
        message.value = 'กรุณากรอกข้อมูลให้ครบทุกช่อง';
        return;
    }

    if (password.value.length < 6) {
        error.value = true;
        message.value = 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
        return;
    }

    if (password.value !== confirmPassword.value) {
        error.value = true;
        message.value = 'รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน';
        return;
    }

    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        await api.post('/auth/register', {
            full_name: fullName.value,
            email: email.value,
            department: department.value,
            password: password.value
        });

        router.push({ path: '/login', query: { registered: '1' } });
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);

        error.value = true;
        message.value = err.response?.status === 409
            ? 'อีเมลนี้ถูกใช้งานแล้ว'
            : getErrorMessage(err, 'สมัครสมาชิกไม่สำเร็จ');
    }
    finally {
        loading.value = false;
    }
};
</script>

<template>
    <div class="min-h-screen bg-slate-100 lg:grid lg:grid-cols-2">
        <section class="hidden flex-col justify-between bg-gradient-to-br from-slate-900 via-blue-950 to-blue-800 p-12 text-white lg:flex">
            <div class="flex items-center gap-3">
                <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500">
                    <Icon name="check" class="h-6 w-6" />
                </div>
                <div>
                    <p class="text-lg font-semibold">ระบบประเมินบุคลากร</p>
                    <p class="text-sm text-blue-200">Personnel Evaluation System</p>
                </div>
            </div>

            <div class="max-w-lg">
                <h1 class="text-4xl font-semibold leading-tight">
                    สมัครสมาชิก<br />
                    เพื่อเริ่มประเมินตนเอง
                </h1>
                <p class="mt-5 text-base leading-7 text-blue-100">
                    บัญชีที่สมัครจากหน้านี้จะเป็นผู้รับการประเมิน (Assessee)
                    โดยอัตโนมัติ และสามารถเริ่มทำแบบประเมินเมื่อรอบประเมินเปิดใช้งาน
                </p>

                <div class="mt-10 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
                    <span class="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
                        <Icon name="info" class="h-4 w-4" />
                    </span>
                    <p class="text-sm leading-6 text-blue-50">
                        หากต้องการบัญชีผู้ประเมิน ประธานกรรมการ หรือเจ้าหน้าที่
                        กรุณาติดต่อผู้ดูแลระบบ
                    </p>
                </div>
            </div>

            <p class="text-xs text-blue-200">ระบบประเมินบุคลากร · ใช้งานภายในองค์กร</p>
        </section>

        <section class="flex min-h-screen items-center justify-center p-4 sm:p-8">
            <div class="card w-full max-w-md p-6 sm:p-8">
                <div class="mb-8 flex items-center gap-3 lg:hidden">
                    <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                        <Icon name="check" class="h-5 w-5" />
                    </div>
                    <div>
                        <p class="text-sm font-semibold text-slate-900">ระบบประเมินบุคลากร</p>
                        <p class="text-xs text-slate-500">Personnel Evaluation System</p>
                    </div>
                </div>

                <div>
                    <h2 class="text-2xl font-semibold text-slate-900">สมัครสมาชิก</h2>
                    <p class="mt-1 text-sm text-slate-500">สำหรับผู้รับการประเมินเท่านั้น</p>
                </div>

                <div v-if="message" class="alert mt-5" :class="error ? 'alert-error' : 'alert-success'">
                    <span>{{ message }}</span>
                </div>

                <form class="mt-6 space-y-4" @submit.prevent="register">
                    <div>
                        <label class="label" for="full_name">ชื่อ–นามสกุล</label>
                        <div class="relative">
                            <Icon name="user" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                id="full_name"
                                v-model.trim="fullName"
                                type="text"
                                class="input pl-10"
                                placeholder="ชื่อและนามสกุล"
                                autocomplete="name"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label class="label" for="email">อีเมล</label>
                        <div class="relative">
                            <Icon name="mail" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                id="email"
                                v-model.trim="email"
                                type="email"
                                class="input pl-10"
                                placeholder="name@example.com"
                                autocomplete="email"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label class="label" for="department">หน่วยงาน / แผนก</label>
                        <div class="relative">
                            <Icon name="building" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                id="department"
                                v-model.trim="department"
                                type="text"
                                class="input pl-10"
                                placeholder="เช่น ฝ่ายวิชาการ"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label class="label" for="password">รหัสผ่าน</label>
                        <div class="relative">
                            <Icon name="lock" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                id="password"
                                v-model="password"
                                :type="showPassword ? 'text' : 'password'"
                                class="input pl-10 pr-16"
                                placeholder="อย่างน้อย 6 ตัวอักษร"
                                autocomplete="new-password"
                                required
                            />
                            <button
                                type="button"
                                class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-slate-700"
                                @click="showPassword = !showPassword"
                            >
                                {{ showPassword ? 'ซ่อน' : 'แสดง' }}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label class="label" for="confirm_password">ยืนยันรหัสผ่าน</label>
                        <div class="relative">
                            <Icon name="lock" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                id="confirm_password"
                                v-model="confirmPassword"
                                :type="showPassword ? 'text' : 'password'"
                                class="input pl-10"
                                placeholder="กรอกรหัสผ่านอีกครั้ง"
                                autocomplete="new-password"
                                required
                            />
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary w-full" :disabled="loading">
                        <span v-if="loading" class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                        {{ loading ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก' }}
                    </button>
                </form>

                <div class="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-500">
                    มีบัญชีอยู่แล้ว?
                    <RouterLink to="/login" class="link">เข้าสู่ระบบ</RouterLink>
                </div>
            </div>
        </section>
    </div>
</template>
