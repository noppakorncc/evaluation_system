<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal.vue';
import Icon from '../../components/Icon.vue';
import Loading from '../../components/Loading.vue';
import Modal from '../../components/Modal.vue';
import { getErrorMessage, roleLabels } from '../../utils';

const role = localStorage.getItem('role') || '';
const canManage = computed(() => role === 'admin');

const users = ref([]);
const search = ref('');
const roleFilter = ref('');

const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);
const error = ref(false);
const message = ref('');

const showModal = ref(false);
const editingId = ref(null);
const deletingUser = ref(null);

const emptyForm = () => ({
    email: '',
    password: '',
    full_name: '',
    department: '',
    role: 'assessee'
});

const form = ref(emptyForm());

const roleClasses = {
    admin: 'bg-purple-50 text-purple-700',
    hr: 'bg-blue-50 text-blue-700',
    assessee: 'bg-slate-100 text-slate-600',
    evaluator: 'bg-emerald-50 text-emerald-700',
    chair: 'bg-amber-50 text-amber-700'
};

const filteredUsers = computed(() => {
    const keyword = search.value.toLowerCase().trim();

    return users.value.filter((user) => {
        const matchKeyword = !keyword || [user.full_name, user.email, user.department]
            .some((value) => (value || '').toLowerCase().includes(keyword));

        const matchRole = !roleFilter.value || user.role === roleFilter.value;

        return matchKeyword && matchRole;
    });
});

const getUsers = async () => {
    try {
        loading.value = true;
        error.value = false;
        message.value = '';

        const response = await api.get('/users');
        users.value = response.data.data.users;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = getErrorMessage(err, 'ไม่สามารถโหลดข้อมูลบุคลากรได้');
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

const openEdit = (user) => {
    editingId.value = user.id;
    form.value = {
        email: user.email,
        password: '',
        full_name: user.full_name,
        department: user.department,
        role: user.role
    };
    error.value = false;
    message.value = '';
    showModal.value = true;
};

const saveUser = async () => {
    if (!form.value.full_name || !form.value.department || !form.value.role) {
        error.value = true;
        message.value = 'กรุณากรอกชื่อ แผนก และบทบาทให้ครบ';
        return;
    }

    if (!editingId.value && (!form.value.email || !form.value.password)) {
        error.value = true;
        message.value = 'กรุณากรอกอีเมลและรหัสผ่าน';
        return;
    }

    if (!editingId.value && form.value.password.length < 6) {
        error.value = true;
        message.value = 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
        return;
    }

    try {
        saving.value = true;
        error.value = false;
        message.value = '';

        if (editingId.value) {
            await api.put(`/users/${editingId.value}`, {
                full_name: form.value.full_name,
                department: form.value.department,
                role: form.value.role
            });

            message.value = 'แก้ไขข้อมูลบุคลากรสำเร็จ';
        }
        else {
            await api.post('/users', {
                email: form.value.email,
                password: form.value.password,
                full_name: form.value.full_name,
                department: form.value.department,
                role: form.value.role
            });

            message.value = 'เพิ่มบุคลากรสำเร็จ';
        }

        showModal.value = false;
        await getUsers();
        error.value = false;
        message.value = editingId.value ? 'แก้ไขข้อมูลบุคลากรสำเร็จ' : 'เพิ่มบุคลากรสำเร็จ';
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        error.value = true;
        message.value = err.response?.status === 409
            ? 'อีเมลนี้ถูกใช้งานแล้ว'
            : getErrorMessage(err, 'บันทึกข้อมูลบุคลากรไม่สำเร็จ');
    }
    finally {
        saving.value = false;
    }
};

const askDelete = (user) => {
    deletingUser.value = user;
};

const deleteUser = async () => {
    if (!deletingUser.value) {
        return;
    }

    try {
        deleting.value = true;
        error.value = false;
        message.value = '';

        await api.delete(`/users/${deletingUser.value.id}`);

        const deletedName = deletingUser.value.full_name;
        deletingUser.value = null;

        await getUsers();
        error.value = false;
        message.value = `ลบ ${deletedName} สำเร็จ`;
    }
    catch (err) {
        console.log(err.response?.status, err.response?.data?.message);
        deletingUser.value = null;
        error.value = true;
        message.value = getErrorMessage(err, 'ลบข้อมูลบุคลากรไม่สำเร็จ');
    }
    finally {
        deleting.value = false;
    }
};

onMounted(getUsers);
</script>

<template>
    <div class="space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 class="page-title">บุคลากร</h1>
                <p class="page-subtitle">จัดการข้อมูลผู้ใช้งานในระบบและบทบาทการทำงาน</p>
            </div>

            <button v-if="canManage" type="button" class="btn btn-primary" @click="openCreate">
                <Icon name="plus" class="h-4 w-4" />
                เพิ่มบุคลากร
            </button>
        </div>

        <div v-if="message && !showModal" class="alert" :class="error ? 'alert-error' : 'alert-success'">
            <span>{{ message }}</span>
            <button type="button" class="text-current/70 hover:text-current" @click="message = ''">
                <Icon name="close" class="h-4 w-4" />
            </button>
        </div>

        <div v-if="!canManage" class="alert alert-info">
            <div class="flex items-start gap-2">
                <Icon name="info" class="mt-0.5 h-5 w-5 shrink-0" />
                <span>คุณสามารถดูข้อมูลบุคลากรได้ แต่การเพิ่ม แก้ไข และลบข้อมูลทำได้เฉพาะผู้ดูแลระบบ</span>
            </div>
        </div>

        <div class="card overflow-hidden">
            <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
                <div class="relative flex-1">
                    <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        v-model="search"
                        type="text"
                        class="input pl-10"
                        placeholder="ค้นหาชื่อ อีเมล หรือแผนก..."
                    />
                </div>

                <select v-model="roleFilter" class="input sm:w-52">
                    <option value="">ทุกบทบาท</option>
                    <option value="admin">ผู้ดูแลระบบ</option>
                    <option value="hr">เจ้าหน้าที่ HR</option>
                    <option value="assessee">ผู้รับการประเมิน</option>
                    <option value="evaluator">ผู้ประเมิน</option>
                    <option value="chair">ประธานกรรมการ</option>
                </select>

                <span class="whitespace-nowrap text-sm text-slate-500">
                    ทั้งหมด {{ filteredUsers.length }} คน
                </span>
            </div>

            <Loading v-if="loading" text="กำลังโหลดข้อมูลบุคลากร..." />

            <div v-else-if="filteredUsers.length" class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-slate-50">
                        <tr>
                            <th class="table-th">ชื่อ–นามสกุล</th>
                            <th class="table-th">แผนก</th>
                            <th class="table-th">บทบาท</th>
                            <th v-if="canManage" class="table-th text-right">การจัดการ</th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-slate-100">
                        <tr v-for="user in filteredUsers" :key="user.id" class="hover:bg-slate-50">
                            <td class="table-td">
                                <div class="flex items-center gap-3">
                                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                        {{ (user.full_name || 'U').charAt(0) }}
                                    </div>
                                    <div class="min-w-0">
                                        <p class="truncate font-medium text-slate-800">{{ user.full_name }}</p>
                                        <p class="truncate text-xs text-slate-500">{{ user.email }}</p>
                                    </div>
                                </div>
                            </td>

                            <td class="table-td">{{ user.department }}</td>

                            <td class="table-td">
                                <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium" :class="roleClasses[user.role]">
                                    {{ roleLabels[user.role] || user.role }}
                                </span>
                            </td>

                            <td v-if="canManage" class="table-td">
                                <div class="flex justify-end gap-1">
                                    <button
                                        type="button"
                                        class="btn btn-ghost btn-sm"
                                        title="แก้ไข"
                                        @click="openEdit(user)"
                                    >
                                        <Icon name="edit" class="h-4 w-4" />
                                    </button>

                                    <button
                                        type="button"
                                        class="btn btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
                                        title="ลบ"
                                        @click="askDelete(user)"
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
                    <Icon name="users" class="h-6 w-6" />
                </div>
                <p class="text-sm font-medium text-slate-700">ไม่พบข้อมูลบุคลากร</p>
                <p class="mt-1 text-sm text-slate-500">ลองเปลี่ยนคำค้นหาหรือตัวกรองบทบาท</p>
            </div>
        </div>

        <Modal :show="showModal" :title="editingId ? 'แก้ไขข้อมูลบุคลากร' : 'เพิ่มบุคลากร'" @close="showModal = false">
            <div v-if="message" class="alert mb-4" :class="error ? 'alert-error' : 'alert-success'">
                <span>{{ message }}</span>
            </div>

            <form id="user-form" class="space-y-4" @submit.prevent="saveUser">
                <div>
                    <label class="label" for="user_full_name">ชื่อ–นามสกุล</label>
                    <input
                        id="user_full_name"
                        v-model.trim="form.full_name"
                        type="text"
                        class="input"
                        placeholder="ชื่อและนามสกุล"
                        required
                    />
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label class="label" for="user_email">อีเมล</label>
                        <input
                            id="user_email"
                            v-model.trim="form.email"
                            type="email"
                            class="input"
                            placeholder="name@example.com"
                            :disabled="Boolean(editingId)"
                            required
                        />
                        <p v-if="editingId" class="mt-1 text-xs text-slate-400">ไม่สามารถเปลี่ยนอีเมลได้</p>
                    </div>

                    <div v-if="!editingId">
                        <label class="label" for="user_password">รหัสผ่าน</label>
                        <input
                            id="user_password"
                            v-model="form.password"
                            type="password"
                            class="input"
                            placeholder="อย่างน้อย 6 ตัวอักษร"
                            required
                        />
                    </div>
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label class="label" for="user_department">หน่วยงาน / แผนก</label>
                        <input
                            id="user_department"
                            v-model.trim="form.department"
                            type="text"
                            class="input"
                            placeholder="เช่น ฝ่ายวิชาการ"
                            required
                        />
                    </div>

                    <div>
                        <label class="label" for="user_role">บทบาท</label>
                        <select id="user_role" v-model="form.role" class="input" required>
                            <option value="assessee">ผู้รับการประเมิน</option>
                            <option value="evaluator">ผู้ประเมิน</option>
                            <option value="chair">ประธานกรรมการ</option>
                            <option value="hr">เจ้าหน้าที่ HR</option>
                            <option value="admin">ผู้ดูแลระบบ</option>
                        </select>
                    </div>
                </div>
            </form>

            <template #footer>
                <button type="button" class="btn btn-secondary" :disabled="saving" @click="showModal = false">ยกเลิก</button>
                <button type="submit" form="user-form" class="btn btn-primary" :disabled="saving">
                    {{ saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล' }}
                </button>
            </template>
        </Modal>

        <ConfirmModal
            :show="Boolean(deletingUser)"
            title="ลบข้อมูลบุคลากร"
            :message="deletingUser ? `ต้องการลบ ${deletingUser.full_name} หรือไม่? ข้อมูลการมอบหมาย แบบประเมิน และคะแนนที่เกี่ยวข้องจะถูกลบตามไปด้วย` : ''"
            confirm-text="ลบข้อมูล"
            :loading="deleting"
            @confirm="deleteUser"
            @cancel="deletingUser = null"
        />
    </div>
</template>
