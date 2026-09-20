<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { computed, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWindowScroll } from '@vueuse/core'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import DashboardSidebar from '../dashboard/DashboardSidebar.vue'
import DashboardSiteHeader from '../dashboard/DashboardSiteHeader.vue'
import OverlayScrollbar from './OverlayScrollbar.vue'
import TopEdgeBlur from '../primitives/TopEdgeBlur.vue'
import WorkbenchCommandPalette from '../command/WorkbenchCommandPalette.vue'
import { dashboardHomeDesign, edgeBlurDesign, pageChromeDesign } from '../../design/tokens'
import { useAuthStore } from '../../stores/auth.store'
import { useCourseStore } from '../../stores/course.store'
import { pageChromeKey } from './pageChrome'

const props = defineProps<{ hideTopSearch?: boolean }>()
const auth = useAuthStore()
const courseStore = useCourseStore()
const route = useRoute()
const router = useRouter()

const routeCourseId = computed(() => Number(route.params.courseId))
const currentCourse = computed(() => {
  if (routeCourseId.value > 0) {
    return courseStore.currentCourse?.id === routeCourseId.value
      ? courseStore.currentCourse
      : courseStore.courses.find((course) => course.id === routeCourseId.value) || null
  }
  return courseStore.currentCourse || courseStore.featuredCourse
})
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
const pageDescription = computed(() => route.path === '/dashboard' ? '掌握课程建设进度与待处理事项' : '')
const isDashboardRoute = computed(() => (
  route.path === '/dashboard'
  || (typeof window !== 'undefined' && window.location.pathname === '/dashboard')
))
const displayName = computed(() => auth.user?.username || '当前用户')
const accountLine = computed(() => auth.user?.email || (auth.user ? (auth.isAdmin ? '管理员' : '学习者') : '当前会话'))
const initials = computed(() => displayName.value.trim().slice(0, 2).toUpperCase() || 'U')
// Keep one shared scroll source for title collapse and page chrome state.
// Control opacity remains progressively driven by the CSS scroll timeline.
const { y: scrollY } = useWindowScroll()
const isScrolled = computed(() => scrollY.value > 0)
const compactTitle = ref(pageTitle.value)
const titleCollapsed = ref(false)
const commandPaletteOpen = ref(false)
const activeTitleOwner = ref<symbol | null>(null)
const chromeStyle = {
  '--dashboard-home-sidebar-width': `${dashboardHomeDesign.sidebarWidth}px`,
  '--dashboard-home-page-inset-start': `${dashboardHomeDesign.pageInsetX}px`,
  '--dashboard-home-page-inset-end': `${dashboardHomeDesign.pageInsetEnd}px`,
  '--dashboard-home-page-top': `${dashboardHomeDesign.pageTop}px`,
  '--dashboard-home-rail-width': `${dashboardHomeDesign.overviewRailWidth}px`,
  '--dashboard-home-column-gap': `${dashboardHomeDesign.columnGap}px`,
  '--dashboard-home-search-width': `${dashboardHomeDesign.searchWidth}px`,
  '--dashboard-home-hero-height': `${dashboardHomeDesign.heroHeight}px`,
  '--dashboard-home-overview-height': `${dashboardHomeDesign.overviewHeight}px`,
  '--dashboard-home-task-card-height': `${dashboardHomeDesign.taskCardHeight}px`,
  '--dashboard-home-activity-card-height': `${dashboardHomeDesign.activityCardHeight}px`,
  '--dashboard-home-workflow-card-height': `${dashboardHomeDesign.workflowCardHeight}px`,
  '--dashboard-home-header-control-top': `${dashboardHomeDesign.headerControlTop}px`,
  '--dashboard-home-header-control-size': `${dashboardHomeDesign.headerControlSize}px`,
  '--dashboard-home-header-actions-right': `${dashboardHomeDesign.headerActionsRight}px`,
  '--dashboard-home-header-actions-gap': `${dashboardHomeDesign.headerActionsGap}px`,
  '--dashboard-home-hero-title-size': `${dashboardHomeDesign.heroTitleSize}px`,
  '--dashboard-home-hero-title-top-margin': `${dashboardHomeDesign.heroTitleTopMargin}px`,
  '--dashboard-home-hero-title-line-height': dashboardHomeDesign.heroTitleLineHeight,
  '--dashboard-home-bubble-mobile-opacity': dashboardHomeDesign.heroBubbleMobileOpacity,
  '--dashboard-home-cta-primary-width': `${dashboardHomeDesign.heroCtaPrimaryWidth}px`,
  '--dashboard-home-cta-secondary-width': `${dashboardHomeDesign.heroCtaSecondaryWidth}px`,
  '--dashboard-home-cta-height': `${dashboardHomeDesign.heroCtaHeight}px`,
  '--dashboard-home-cta-gap': `${dashboardHomeDesign.heroActionGap}px`,
  '--dashboard-home-cta-top-margin': `${dashboardHomeDesign.heroActionTopMargin}px`,
  '--dashboard-home-cta-radius': `${dashboardHomeDesign.heroCtaRadius}px`,
  '--dashboard-home-sidebar-header-top': `${dashboardHomeDesign.sidebarHeaderInsetTop}px`,
  '--dashboard-home-sidebar-inset-x': `${dashboardHomeDesign.sidebarHeaderInsetX}px`,
  '--dashboard-home-sidebar-nav-inset-x': `${dashboardHomeDesign.sidebarNavInsetX}px`,
  '--dashboard-home-sidebar-nav-height': `${dashboardHomeDesign.sidebarNavItemHeight}px`,
  '--dashboard-home-sidebar-nav-font-size': `${dashboardHomeDesign.sidebarNavFontSize}px`,
  '--dashboard-home-sidebar-avatar-size': `${dashboardHomeDesign.sidebarAvatarSize}px`,
  '--dashboard-home-upload-canvas-width': `${dashboardHomeDesign.uploadIllustrationCanvasWidth}px`,
  '--page-chrome-height': `${pageChromeDesign.heightPx}px`,
  '--page-chrome-title-action-gap': `${pageChromeDesign.titleActionGapPx}px`,
  '--page-chrome-title-action-gap-mobile': `${pageChromeDesign.titleActionGapMobilePx}px`,
  '--page-chrome-transition-duration': `${pageChromeDesign.titleTransitionMs}ms`,
  '--page-chrome-control-transition-duration': `${pageChromeDesign.controlTransitionMs}ms`,
  '--page-chrome-scrolled-ui-opacity': pageChromeDesign.controlScrolledOpacity,
  '--page-chrome-ui-opacity': 1,
  '--page-chrome-ui-opacity-base': 1,
  '--page-chrome-control-shadow': pageChromeDesign.controlShadow,
  '--page-chrome-control-scrolled-shadow': pageChromeDesign.controlScrolledShadow,
  '--page-chrome-control-hover-shadow': pageChromeDesign.controlHoverShadow,
  '--page-chrome-control-surface-strength': `${pageChromeDesign.controlSurfaceStrength}%`,
  '--page-chrome-control-base-surface-strength': `${pageChromeDesign.controlSurfaceStrength}%`,
  '--page-chrome-control-scrolled-surface-strength': `${pageChromeDesign.controlScrolledSurfaceStrength}%`,
  '--page-chrome-control-backdrop-blur': `${pageChromeDesign.controlBackdropBlurPx}px`,
  '--page-chrome-control-saturation': pageChromeDesign.controlSaturation,
  '--page-edge-scroll-range': `${pageChromeDesign.edgeBlurScrollRangePx}px`,
  '--page-edge-blur-height': `${pageChromeDesign.edgeBlurHeightPx}px`,
  '--page-edge-blur-radius': `${pageChromeDesign.edgeBlurRadiusPx}px`,
  '--page-edge-blur-saturation': pageChromeDesign.edgeBlurSaturation,
  '--page-edge-surface-strength': `${pageChromeDesign.edgeSurfaceStrength}%`,
  '--page-edge-blur-opacity': pageChromeDesign.edgeBlurOpacityMin,
  '--page-edge-blur-opacity-min': pageChromeDesign.edgeBlurOpacityMin,
  '--page-edge-blur-opacity-max': pageChromeDesign.edgeBlurOpacityMax,
  '--page-edge-fallback-strength': `${pageChromeDesign.edgeBlurFallbackStrength}%`,
  '--page-edge-blur-mask': 'none',
  '--page-edge-reduced-solid-stop': `${pageChromeDesign.edgeBlurReducedSolidStop}%`,
  '--dashboard-home-header-edge-height': `${edgeBlurDesign.heightPx}px`,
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

function onGlobalKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    if (!props.hideTopSearch) return
    event.preventDefault()
    commandPaletteOpen.value = true
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKeydown))

watch(routeCourseId, async (id) => {
  if (!courseStore.allCoursesLoaded) {
    try {
      await courseStore.ensureAllCoursesLoaded()
    } catch {
      // Page-level states own API error presentation.
    }
  }
  if (id > 0 && courseStore.currentCourse?.id !== id) {
    try {
      await courseStore.loadCourse(id)
    } catch {
      // Page-level states own API error presentation.
    }
  }
}, { immediate: true })
</script>

<template>
  <SidebarProvider
    class="app-shell min-h-screen bg-background text-foreground"
    data-dashboard-01-business
    :data-dashboard-route="isDashboardRoute"
    :style="chromeStyle"
  >
    <DashboardSidebar
      :current-course="currentCourse"
      :courses="courseStore.courses"
      :user="auth.user"
      :admin="auth.isAdmin"
      :dashboard-mode="isDashboardRoute"
      @logout="logout"
    />
    <SidebarInset class="app-main app-main-flat flex flex-1 flex-col bg-background min-w-0 w-full">
      <TopEdgeBlur :active="isScrolled" />
      <DashboardSiteHeader
        :page-title="compactTitle"
        :page-description="pageDescription"
        :show-header-title="true"
        :title-collapsed="titleCollapsed"
        :is-scrolled="isScrolled"
        :hide-top-search="props.hideTopSearch"
        :dashboard-route="isDashboardRoute"
        :display-name="displayName"
        :account-line="accountLine"
        :initials="initials"
        :admin="auth.isAdmin"
        @logout="logout"
      />
      <div class="app-shell-content flex flex-1 flex-col min-w-0 w-full">
        <slot />
      </div>
    </SidebarInset>
    <WorkbenchCommandPalette
      v-model:open="commandPaletteOpen"
      :current-course-id="currentCourse?.id"
    />
    <OverlayScrollbar />
  </SidebarProvider>
</template>
