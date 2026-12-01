import { createRouter, createWebHistory } from 'vue-router'
import { getStoredUser, getToken } from '../services/api'

import MainLayout from '../layouts/MainLayout.vue'
import Login from '../pages/Login.vue'
import Register from '../pages/Register.vue'
import Dashboard from '../pages/Dashboard.vue'
import Forbidden from '../pages/Forbidden.vue'

import UserList from '../pages/users/UserList.vue'
import UserForm from '../pages/users/UserForm.vue'

import RoundList from '../pages/rounds/RoundList.vue'
import RoundForm from '../pages/rounds/RoundForm.vue'
import RoundDetail from '../pages/rounds/RoundDetail.vue'

import TopicList from '../pages/topics/TopicList.vue'
import TopicForm from '../pages/topics/TopicForm.vue'

import AssignmentList from '../pages/assignments/AssignmentList.vue'

import AssessmentList from '../pages/assessments/AssessmentList.vue'
import AssessmentDetail from '../pages/assessments/AssessmentDetail.vue'
import AssessmentForm from '../pages/assessments/AssessmentForm.vue'

import ApprovalList from '../pages/approvals/ApprovalList.vue'
import ApprovalDetail from '../pages/approvals/ApprovalDetail.vue'

import ResultList from '../pages/results/ResultList.vue'
import ResultDetail from '../pages/results/ResultDetail.vue'

import ReportList from '../pages/reports/ReportList.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: Login,
    meta: { guestOnly: true, title: 'เข้าสู่ระบบ' },
  },
  {
    path: '/register',
    name: 'register',
    component: Register,
    meta: { guestOnly: true, title: 'สมัครสมาชิก' },
  },
  {
    path: '/',
    component: MainLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: { name: 'dashboard' },
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: Dashboard,
        meta: { title: 'แดชบอร์ด' },
      },
      {
        path: 'users',
        name: 'users',
        component: UserList,
        meta: { title: 'จัดการบุคลากร', roles: ['admin', 'hr'] },
      },
      {
        path: 'users/create',
        name: 'user-create',
        component: UserForm,
        meta: { title: 'เพิ่มบุคลากร', roles: ['admin'] },
      },
      {
        path: 'users/:id/edit',
        name: 'user-edit',
        component: UserForm,
        meta: { title: 'แก้ไขข้อมูลบุคลากร', roles: ['admin'] },
      },
      {
        path: 'rounds',
        name: 'rounds',
        component: RoundList,
        meta: { title: 'รอบการประเมิน' },
      },
      {
        path: 'rounds/create',
        name: 'round-create',
        component: RoundForm,
        meta: { title: 'สร้างรอบประเมิน', roles: ['admin', 'hr'] },
      },
      {
        path: 'rounds/:id',
        name: 'round-detail',
        component: RoundDetail,
        meta: { title: 'รายละเอียดรอบประเมิน' },
      },
      {
        path: 'rounds/:id/edit',
        name: 'round-edit',
        component: RoundForm,
        meta: { title: 'แก้ไขรอบประเมิน', roles: ['admin', 'hr'] },
      },
      {
        path: 'topics',
        name: 'topics',
        component: TopicList,
        meta: { title: 'หัวข้อและตัวชี้วัด', roles: ['admin', 'hr'] },
      },
      {
        path: 'topics/create',
        name: 'topic-create',
        component: TopicForm,
        meta: { title: 'เพิ่มหัวข้อประเมิน', roles: ['admin', 'hr'] },
      },
      {
        path: 'topics/:id/edit',
        name: 'topic-edit',
        component: TopicForm,
        meta: { title: 'แก้ไขหัวข้อและตัวชี้วัด', roles: ['admin', 'hr'] },
      },
      {
        path: 'assignments',
        name: 'assignments',
        component: AssignmentList,
        meta: { title: 'มอบหมายผู้ประเมิน', roles: ['admin', 'hr', 'chair'] },
      },
      {
        path: 'assessments',
        name: 'assessments',
        component: AssessmentList,
        meta: { title: 'แบบประเมิน' },
      },
      {
        path: 'assessments/self/:id/edit',
        name: 'assessment-self-form',
        component: AssessmentForm,
        meta: { title: 'แบบประเมินตนเอง', assessmentType: 'self' },
      },
      {
        path: 'assessments/:id/edit',
        name: 'assessment-form',
        component: AssessmentForm,
        meta: { title: 'ให้คะแนนการประเมิน', assessmentType: 'evaluator' },
      },
      {
        path: 'assessments/:id',
        name: 'assessment-detail',
        component: AssessmentDetail,
        meta: { title: 'รายละเอียดแบบประเมิน' },
      },
      {
        path: 'approvals',
        name: 'approvals',
        component: ApprovalList,
        meta: { title: 'รายการรออนุมัติ', roles: ['chair', 'admin'] },
      },
      {
        path: 'approvals/:id',
        name: 'approval-detail',
        component: ApprovalDetail,
        meta: { title: 'ตรวจสอบผลการประเมิน', roles: ['chair', 'admin'] },
      },
      {
        path: 'results',
        name: 'results',
        component: ResultList,
        meta: { title: 'ผลการประเมิน' },
      },
      {
        path: 'results/:id',
        name: 'result-detail',
        component: ResultDetail,
        meta: { title: 'รายละเอียดผลการประเมิน' },
      },
      {
        path: 'reports',
        name: 'reports',
        component: ReportList,
        meta: { title: 'รายงานผลการประเมิน', roles: ['admin', 'hr', 'chair'] },
      },
      {
        path: 'forbidden',
        name: 'forbidden',
        component: Forbidden,
        meta: { title: 'ไม่มีสิทธิ์เข้าถึง' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: { name: 'dashboard' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Route Guard: ตรวจสอบการ Login และ Role ก่อนเข้าทุกหน้า
router.beforeEach((to) => {
  const token = getToken()
  const user = getStoredUser()
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth)

  if (requiresAuth && !token) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.guestOnly && token) {
    return { name: 'dashboard' }
  }

  const roles = to.meta.roles

  if (roles && (!user || !roles.includes(user.role))) {
    return { name: 'forbidden' }
  }

  return true
})

router.afterEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} · ระบบประเมินบุคลากร`
    : 'ระบบประเมินบุคลากร'
})

export default router
