<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { computed, onMounted, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWindowScroll } from '@vueuse/core'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import DashboardSidebar from '../dashboard/DashboardSidebar.vue'
import DashboardSiteHeader from '../dashboard/DashboardSiteHeader.vue'
import { pageChromeDesign } from '../../design/tokens'
import { useAuthStore } from '../../stores/auth.store'
import { useCourseStore } from '../../stores/course.store'
import { pageChromeKey } from './pageChrome'

const props = defineProps<{ hideTopSearch?: boolean }>()
const auth = useAuthStore()
const courseStore = useCourseStore()
const route = useRoute()
const router = useRouter()

const currentCourse = computed(() => courseStore.currentCourse || courseStore.featuredCourse)
const pageTitle = computed(() => {
  if (route.path === '/dashboard') return '工作台'
  if (route.path === '/courses') return '课程管理'
  if (route.path.includes('/graph')) return '知识图谱'
  if (route.path.includes('/review')) return '审核中心'
  if (route.path.includes('/resources') || route.path.includes('/extraction')) return '资源与抽取'
  if (route.path.startsWith('/courses/')) return '课程详情'
  if (route.path.startsWith('/learning-path')) return '学习路径'
  if (route.path === '/search') return '智能搜索'
  if (route.path.startsWith('/nodes/')) return '知识点详情'
  if (route.path === '/profile') return '账号设置'
  if (route.path === '/users') return '用户管理'
  return '知识工作台'
})
const displayName = computed(() => auth.user?.username || '当前用户')
const accountLine = computed(() => auth.user?.email || (auth.user ? (auth.isAdmin ? '管理员' : '学习者') : '当前会话'))
const initials = computed(() => displayName.value.trim().slice(0, 2).toUpperCase() || 'U')
const { y: scrollY } = useWindowScroll()
const isScrolled = computed(() => scrollY.value > 0)
const compactTitle = ref(pageTitle.value)
const titleCollapsed = ref(false)
const activeTitleOwner = ref<symbol | null>(null)
const chromeStyle = {
  '--page-chrome-height': `${pageChromeDesign.heightPx}px`,
  '--page-chrome-transition-duration': `${pageChromeDesign.titleTransitionMs}ms`,
  '--page-chrome-control-transition-duration': `${pageChromeDesign.controlTransitionMs}ms`,
  '--page-chrome-scrolled-ui-opacity': pageChromeDesign.controlScrolledOpacity,
  '--page-chrome-control-surface-strength': `${pageChromeDesign.controlSurfaceStrength}%`,
  '--page-chrome-control-scrolled-surface-strength': `${pageChromeDesign.controlScrolledSurfaceStrength}%`,
  '--page-edge-blur-height': `${pageChromeDesign.edgeBlurHeightPx}px`,
  '--page-edge-blur-radius': `${pageChromeDesign.edgeBlurRadiusPx}px`,
  '--page-edge-blur-saturation': pageChromeDesign.edgeBlurSaturation,
  '--page-edge-blur-transition-delay': `${pageChromeDesign.edgeBlurTransitionDelayMs}ms`,
  '--page-edge-surface-strength': `${pageChromeDesign.edgeBlurSurfaceStrength}%`,
  '--page-edge-surface-mid-strength': `${pageChromeDesign.edgeBlurSurfaceMidStrength}%`,
  '--page-edge-surface-mid-stop': `${pageChromeDesign.edgeBlurSurfaceMidStop}%`,
  '--page-edge-fallback-strength': `${pageChromeDesign.edgeBlurFallbackStrength}%`,
  '--page-edge-blur-mask': `linear-gradient(to bottom, #000 0%, #000 ${pageChromeDesign.edgeBlurMaskSolidEndPct}%, rgba(0, 0, 0, ${pageChromeDesign.edgeBlurMaskSoftOpacity}) ${pageChromeDesign.edgeBlurMaskSoftEndPct}%, rgba(0, 0, 0, ${pageChromeDesign.edgeBlurMaskFadeOpacity}) ${pageChromeDesign.edgeBlurMaskFadeEndPct}%, transparent 100%)`,
  '--page-edge-reduced-solid-stop': `${pageChromeDesign.edgeBlurReducedSolidStop}%`,
} as CSSProperties

provide(pageChromeKey, {
  scrollY,
  registerTitle(owner, title) {
    activeTitleOwner.value = owner
    compactTitle.value = title
    titleCollapsed.value = false
  },
  updateTitle(owner, title) {
    if (activeTitleOwner.value === owner) compactTitle.value = title
  },
  updateCollapsed(owner, collapsed) {
    if (activeTitleOwner.value === owner) titleCollapsed.value = collapsed
  },
  unregisterTitle(owner) {
    if (activeTitleOwner.value !== owner) return
    activeTitleOwner.value = null
    compactTitle.value = pageTitle.value
    titleCollapsed.value = false
  },
})

watch(() => route.fullPath, () => {
  activeTitleOwner.value = null
  compactTitle.value = pageTitle.value
  titleCollapsed.value = false
})

function logout() {
  auth.logout()
  void router.push('/login')
}

onMounted(async () => {
  if (courseStore.courseTotal === 0 || courseStore.courses.length < courseStore.courseTotal) {
    try {
      await courseStore.loadAllCourses()
    } catch {
      // Page-level states own API error presentation.
    }
  }
  const routeCourseId = Number(route.params.courseId)
  if (routeCourseId > 0 && courseStore.currentCourse?.id !== routeCourseId) {
    try {
      await courseStore.loadCourse(routeCourseId)
    } catch {
      // Page-level states own API error presentation.
    }
  }
})
</script>

<template>
  <SidebarProvider
    class="app-shell"
    data-dashboard-01-business
    :style="chromeStyle"
  >
    <DashboardSidebar
      :current-course="currentCourse"
      :courses="courseStore.courses"
      :user="auth.user"
      :admin="auth.isAdmin"
      @logout="logout"
    />
    <SidebarInset class="app-main app-main-flat">
      <DashboardSiteHeader
        :page-title="compactTitle"
        :title-collapsed="titleCollapsed"
        :is-scrolled="isScrolled"
        :hide-top-search="props.hideTopSearch"
        :course-id="currentCourse?.id"
        :display-name="displayName"
        :account-line="accountLine"
        :initials="initials"
        :admin="auth.isAdmin"
        @logout="logout"
      />
      <div class="app-shell-content flex flex-1 flex-col">
        <slot />
      </div>
    </SidebarInset>
  </SidebarProvider>
</template>
