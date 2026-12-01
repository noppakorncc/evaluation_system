<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../../api';
import Icon from '../../components/Icon.vue';
import { getErrorMessage, setAuth } from '../../utils';

const router = useRouter();
const route = useRoute();

const email = ref('');
const password = ref('');
const showPassword = ref(false);

const loading = ref(false);
const error = ref(false);
const message = ref('');

if (route.query.expired) {
    error.value = true;
    message.value = 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่';
}

if (route.query.registered) {
    error.value = false;
    message.value = 'สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ';
}

const login = async () => {
    if (!email.value || !password.value) {
        error.value = true;
        message.value = 'กรุณากรอกอีเมลและรหัสผ่าน';
        return;
    }

    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const response = await api.post('/auth/login', {
            email: email.value,
            password: password.value
        });

        const user = response.data.data.user;
        const token = response.data.data.jwt_token.token;

        setAuth(token, user);
        router.push('/dashboard');
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);

        error.value = true;
        message.value = err.response?.status === 401
            ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
            : getErrorMessage(err, 'เข้าสู่ระบบไม่สำเร็จ');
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
                    ประเมินบุคลากร<br />
                    อย่างเป็นระบบ โปร่งใส
                </h1>
                <p class="mt-5 text-base leading-7 text-blue-100">
                    ระบบสารสนเทศสำหรับการประเมินผลบุคลากร ตั้งแต่การกำหนดรอบ
                    ตัวชี้วัด การให้คะแนน ไปจนถึงการอนุมัติและรายงานผล
                </p>

                <div class="mt-10 space-y-4">
                    <div class="flex items-center gap-3">
                        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
                            <Icon name="clipboard" class="h-4 w-4" />
                        </span>
                        <span class="text-sm text-blue-50">ประเมินตนเองและบันทึกฉบับร่างได้</span>
                    </div>
                    <div class="flex items-center gap-3">
                        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
                            <Icon name="users" class="h-4 w-4" />
                        </span>
                        <span class="text-sm text-blue-50">กรรมการหลายคนร่วมให้คะแนน</span>
                    </div>
                    <div class="flex items-center gap-3">
                        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
                            <Icon name="chart" class="h-4 w-4" />
                        </span>
                        <span class="text-sm text-blue-50">สรุปผลและอนุมัติอย่างมีขั้นตอน</span>
                    </div>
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
                    <h2 class="text-2xl font-semibold text-slate-900">เข้าสู่ระบบ</h2>
                    <p class="mt-1 text-sm text-slate-500">กรอกอีเมลและรหัสผ่านเพื่อเข้าใช้งาน</p>
                </div>

                <div v-if="message" class="alert mt-5" :class="error ? 'alert-error' : 'alert-success'">
                    <span>{{ message }}</span>
                </div>

                <form class="mt-6 space-y-4" @submit.prevent="login">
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
                        <label class="label" for="password">รหัสผ่าน</label>
                        <div class="relative">
                            <Icon name="lock" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                id="password"
                                v-model="password"
                                :type="showPassword ? 'text' : 'password'"
                                class="input pl-10 pr-16"
                                placeholder="รหัสผ่าน"
                                autocomplete="current-password"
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

                    <button type="submit" class="btn btn-primary w-full" :disabled="loading">
                        <span v-if="loading" class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                        {{ loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
                    </button>
                </form>

                <div class="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-500">
                    ยังไม่มีบัญชี?
                    <RouterLink to="/register" class="link">สมัครสมาชิก</RouterLink>
                </div>
            </div>
        </section>
    </div>
</template>
