import { createRouter, createWebHistory } from 'vue-router'
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth.store'
import { routePaths, routePatterns } from '../lib/routes'

export const routeLoadError = ref(false)

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() {
    return { top: 0 }
  },
  routes: [
    { path: routePaths.root, redirect: import.meta.env.VITE_PUBLIC_DEMO === 'true' ? routePaths.landing : routePaths.dashboard },
    // Old public demo links pointed here.
    { path: '/demo', redirect: routePaths.landing },
    { path: routePaths.landing, component: () => import('../pages/LandingPage.vue'), meta: { public: true } },
    { path: routePaths.login, component: () => import('../pages/LoginPage.vue'), meta: { public: true } },
    { path: routePaths.register, component: () => import('../pages/RegisterPage.vue'), meta: { public: true } },
    ...(import.meta.env.DEV ? [
      { path: routePaths.referenceDashboard, component: () => import('../reference/dashboard-01/page.vue'), meta: { reference: true } },
    ] : []),
    { path: routePaths.dashboard, component: () => import('../pages/DashboardPage.vue') },
    ...(import.meta.env.DEV ? [
      { path: routePaths.componentStates, component: () => import('../pages/ComponentStatesPage.vue'), meta: { utility: true } },
    ] : []),
    { path: routePaths.courses, component: () => import('../pages/CourseManagementPage.vue') },
    { path: routePatterns.courseResources, component: () => import('../pages/CourseDetailPage.vue') },
    { path: routePatterns.courseExtraction, component: () => import('../pages/CourseDetailPage.vue') },
    { path: routePatterns.courseReview, component: () => import('../pages/ReviewPage.vue'), meta: { admin: true } },
    { path: routePatterns.courseDetail, component: () => import('../pages/CourseDetailPage.vue') },
    { path: routePatterns.courseGraph, component: () => import('../pages/GraphPage.vue') },
    { path: routePatterns.learningPath, component: () => import('../pages/LearningPathPage.vue') },
    { path: routePatterns.nodeDetail, component: () => import('../pages/NodeDetailPage.vue') },
    { path: routePaths.profile, component: () => import('../pages/ProfilePage.vue') },
    { path: routePaths.users, component: () => import('../pages/UsersPage.vue'), meta: { admin: true } },
    { path: routePatterns.notFound, redirect: routePaths.dashboard },
  ],
})

router.onError(() => {
  routeLoadError.value = true
})

router.beforeEach(async (to) => {
  routeLoadError.value = false
  const auth = useAuthStore()
  if (to.meta.reference) return true
  if (auth.token && !auth.user) {
    try {
      await auth.loadMe()
    } catch {
      auth.logout()
    }
  }
  if (!to.meta.public && !auth.isAuthenticated) return routePaths.login
  if (to.meta.admin && !auth.isAdmin) return routePaths.dashboard
  if (to.meta.public && auth.isAuthenticated && to.path !== routePaths.landing) return routePaths.dashboard
  return true
})
