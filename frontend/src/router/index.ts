import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.store'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() {
    return { top: 0 }
  },
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/login', component: () => import('../pages/LoginPage.vue'), meta: { public: true } },
    { path: '/register', component: () => import('../pages/RegisterPage.vue'), meta: { public: true } },
    ...(import.meta.env.DEV ? [
      { path: '/__reference/dashboard-01', component: () => import('../reference/dashboard-01/page.vue'), meta: { reference: true } },
    ] : []),
    { path: '/dashboard', component: () => import('../pages/DashboardPage.vue') },
    ...(import.meta.env.DEV ? [
      { path: '/component-states', component: () => import('../pages/ComponentStatesPage.vue'), meta: { utility: true } },
    ] : []),
    { path: '/courses', component: () => import('../pages/CourseManagementPage.vue') },
    { path: '/courses/:courseId/resources', component: () => import('../pages/CourseDetailPage.vue') },
    { path: '/courses/:courseId/extraction', component: () => import('../pages/CourseDetailPage.vue') },
    { path: '/courses/:courseId/review/:taskId?', component: () => import('../pages/ReviewPage.vue'), meta: { admin: true } },
    { path: '/courses/:courseId', component: () => import('../pages/CourseDetailPage.vue') },
    { path: '/courses/:courseId/graph', component: () => import('../pages/GraphPage.vue') },
    { path: '/search', component: () => import('../pages/SearchPage.vue'), meta: { hideTopSearch: true } },
    { path: '/learning-path/:nodeId?', component: () => import('../pages/LearningPathPage.vue') },
    { path: '/nodes/:nodeId', component: () => import('../pages/NodeDetailPage.vue') },
    { path: '/profile', component: () => import('../pages/ProfilePage.vue') },
    { path: '/users', component: () => import('../pages/UsersPage.vue'), meta: { admin: true } },
    { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (to.meta.reference) return true
  if (auth.token && !auth.user) {
    try {
      await auth.loadMe()
    } catch {
      auth.logout()
    }
  }
  if (!to.meta.public && !auth.isAuthenticated) return '/login'
  if (to.meta.admin && !auth.isAdmin) return '/dashboard'
  if (to.meta.public && auth.isAuthenticated) return '/dashboard'
  return true
})
