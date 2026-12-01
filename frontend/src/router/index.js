import { createRouter, createWebHistory } from 'vue-router';
import AppLayout from '../components/AppLayout.vue';
import Login from '../views/auth/Login.vue';
import Register from '../views/auth/Register.vue';
import Dashboard from '../views/Dashboard.vue';
import Personnel from '../views/shared/Personnel.vue';
import Rounds from '../views/shared/Rounds.vue';
import Topics from '../views/shared/Topics.vue';
import Indicators from '../views/shared/Indicators.vue';
import Assignments from '../views/shared/Assignments.vue';
import Results from '../views/shared/Results.vue';
import SelfAssessments from '../views/assessee/SelfAssessments.vue';
import SelfAssessmentForm from '../views/assessee/SelfAssessmentForm.vue';
import MyResults from '../views/assessee/MyResults.vue';
import Assigned from '../views/evaluator/Assigned.vue';
import Evaluate from '../views/evaluator/Evaluate.vue';
import Approvals from '../views/chair/Approvals.vue';
import Review from '../views/chair/Review.vue';

const routes = [
    {
        path: '/login',
        component: Login,
        meta: { public: true, title: 'เข้าสู่ระบบ' }
    },
    {
        path: '/register',
        component: Register,
        meta: { public: true, title: 'สมัครสมาชิก' }
    },
    {
        path: '/',
        component: AppLayout,
        redirect: '/dashboard',
        children: [
            {
                path: 'dashboard',
                component: Dashboard,
                meta: { title: 'ภาพรวม', roles: ['admin', 'hr', 'assessee', 'evaluator', 'chair'] }
            },
            {
                path: 'personnel',
                component: Personnel,
                meta: { title: 'บุคลากร', roles: ['admin', 'hr'] }
            },
            {
                path: 'rounds',
                component: Rounds,
                meta: { title: 'รอบประเมิน', roles: ['admin', 'hr'] }
            },
            {
                path: 'topics',
                component: Topics,
                meta: { title: 'หัวข้อประเมิน', roles: ['admin', 'hr'] }
            },
            {
                path: 'indicators',
                component: Indicators,
                meta: { title: 'ตัวชี้วัด', roles: ['admin', 'hr'] }
            },
            {
                path: 'assignments',
                component: Assignments,
                meta: { title: 'การมอบหมาย', roles: ['admin', 'hr'] }
            },
            {
                path: 'self-assessments',
                component: SelfAssessments,
                meta: { title: 'ประเมินตนเอง', roles: ['assessee'] }
            },
            {
                path: 'self-assessments/:id',
                component: SelfAssessmentForm,
                meta: { title: 'แบบประเมินตนเอง', roles: ['assessee'] }
            },
            {
                path: 'my-results',
                component: MyResults,
                meta: { title: 'ผลของฉัน', roles: ['assessee'] }
            },
            {
                path: 'assigned',
                component: Assigned,
                meta: { title: 'งานที่ต้องประเมิน', roles: ['evaluator'] }
            },
            {
                path: 'evaluate/:id',
                component: Evaluate,
                meta: { title: 'ให้คะแนน', roles: ['evaluator'] }
            },
            {
                path: 'approvals',
                component: Approvals,
                meta: { title: 'รายการรออนุมัติ', roles: ['chair'] }
            },
            {
                path: 'approvals/:id',
                component: Review,
                meta: { title: 'ตรวจสอบผลการประเมิน', roles: ['chair'] }
            },
            {
                path: 'results',
                component: Results,
                meta: { title: 'รายงานผล', roles: ['admin', 'hr', 'chair'] }
            }
        ]
    },
    {
        path: '/:pathMatch(.*)*',
        redirect: '/dashboard'
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior() {
        return { top: 0 };
    }
});

router.beforeEach((to) => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');

    if (to.meta.public) {
        return token ? '/dashboard' : true;
    }

    if (!token) {
        return '/login';
    }

    if (to.meta.roles && !to.meta.roles.includes(role)) {
        return '/dashboard';
    }

    return true;
});

router.afterEach((to) => {
    document.title = to.meta.title
        ? `${to.meta.title} | ระบบประเมินบุคลากร`
        : 'ระบบประเมินบุคลากร';
});

export default router;
