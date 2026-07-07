import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.store'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/courses' },
    { path: '/login', component: () => import('../pages/LoginPage.vue'), meta: { public: true } },
    { path: '/register', component: () => import('../pages/RegisterPage.vue'), meta: { public: true } },
    { path: '/courses', component: () => import('../pages/CourseListPage.vue') },
    { path: '/courses/:courseId', component: () => import('../pages/CourseDetailPage.vue') },
    { path: '/courses/:courseId/graph', component: () => import('../pages/GraphPage.vue') },
    { path: '/courses/:courseId/review/:taskId', component: () => import('../pages/ReviewPage.vue'), meta: { admin: true } },
    { path: '/users', component: () => import('../pages/UsersPage.vue'), meta: { admin: true } },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (auth.token && !auth.user) {
    try {
      await auth.loadMe()
    } catch {
      auth.logout()
    }
  }
  if (!to.meta.public && !auth.isAuthenticated) return '/login'
  if (to.meta.admin && !auth.isAdmin) return '/courses'
  if (to.meta.public && auth.isAuthenticated) return '/courses'
  return true
})
