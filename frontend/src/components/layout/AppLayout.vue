<script setup lang="ts">
import { computed, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWindowScroll } from '@vueuse/core'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import WorkbenchSidebar from './WorkbenchSidebar.vue'
import WorkbenchSiteHeader from './WorkbenchSiteHeader.vue'
import TopEdgeBlur from '../primitives/TopEdgeBlur.vue'
import OverlayScrollbar from './OverlayScrollbar.vue'
import { useAuthStore } from '../../stores/auth.store'
import { useCourseStore } from '../../stores/course.store'
import {
  courseRouteSections,
  getCourseRouteKind,
  parsePositiveRouteId,
  routePaths,
  routePresentation,
} from '../../lib/routes'
import { pageChromeKey } from './pageChrome'
import { userRolePresentation } from '../../domain/userModel'

const auth = useAuthStore()
const courseStore = useCourseStore()
const route = useRoute()
const router = useRouter()

const routeCourseId = computed(() => parsePositiveRouteId(route.params.courseId) ?? 0)
const currentCourse = computed(() => {
  if (routeCourseId.value > 0) {
    return courseStore.currentCourse?.id === routeCourseId.value
      ? courseStore.currentCourse
      : courseStore.courses.find((course) => course.id === routeCourseId.value) || null
  }
  return courseStore.featuredCourse
})
const headerSearchCourseId = computed(() => currentCourse.value?.id)
const courseRouteKind = computed(() => getCourseRouteKind(route.path))
const pageTitle = computed(() => {
  if (route.path === routePaths.dashboard) return routePresentation.dashboard.pageTitle
  if (route.path === routePaths.courses) return routePresentation.courses.pageTitle
  if (courseRouteKind.value === courseRouteSections.graph) return routePresentation.graph.pageTitle
  if (courseRouteKind.value === courseRouteSections.review) return routePresentation.review.pageTitle
  if (courseRouteKind.value === courseRouteSections.resources || courseRouteKind.value === courseRouteSections.extraction) return routePresentation.resources.pageTitle
  if (courseRouteKind.value === 'detail') return routePresentation.courseDetail.pageTitle
  if (route.path.startsWith(routePaths.learningPath)) return routePresentation.learningPath.pageTitle
  if (route.path.startsWith(`${routePaths.nodes}/`)) return routePresentation.nodeDetail.pageTitle
  if (route.path === routePaths.profile) return routePresentation.profile.pageTitle
  if (route.path === routePaths.users) return routePresentation.users.pageTitle
  return routePresentation.fallback.pageTitle
})
const displayName = computed(() => auth.user?.username || '当前用户')
const accountLine = computed(() => auth.user?.email || (auth.user ? userRolePresentation(auth.user.role).label : '当前会话'))
const initials = computed(() => displayName.value.trim().slice(0, 2).toUpperCase() || 'U')
const isDashboardRoute = computed(() => route.path === routePaths.dashboard)
// Keep one shared scroll source for title collapse and page chrome state.
// Control opacity remains progressively driven by the CSS scroll timeline.
const { y: scrollY } = useWindowScroll()
const isScrolled = computed(() => scrollY.value > 0)
const compactTitle = ref<string>(pageTitle.value)
const titleCollapsed = ref(false)
const activeTitleOwner = ref<symbol | null>(null)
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
  // Vue Router reuses page components for parameter-only navigation.
  // Keep their mounted PageHeader registered until it actually unmounts.
  compactTitle.value = pageTitle.value
  titleCollapsed.value = false
})

function logout() {
  auth.logout()
  void router.push(routePaths.login)
}

watch(routeCourseId, async () => {
  if (!courseStore.allCoursesLoaded) {
    try {
      await courseStore.ensureAllCoursesLoaded()
    } catch {
      // Page-level states own API error presentation.
    }
  }
}, { immediate: true })
</script>

<template>
  <SidebarProvider
    class="app-shell min-h-screen text-foreground"
    :data-dashboard-route="isDashboardRoute"
  >
    <WorkbenchSidebar
      :current-course="currentCourse"
      :courses="courseStore.courses"
      :admin="auth.isAdmin"
    />
    <SidebarInset
      variant="flat"
      class="app-main flex flex-1 flex-col min-w-0 w-full"
    >
      <TopEdgeBlur :active="isScrolled" />
      <WorkbenchSiteHeader
        :page-title="compactTitle"
        :display-name="displayName"
        :account-line="accountLine"
        :initials="initials"
        :admin="auth.isAdmin"
        :title-collapsed="titleCollapsed"
        :is-scrolled="isScrolled"
        :dashboard-route="isDashboardRoute"
        :current-course-id="headerSearchCourseId"
        @logout="logout"
      />
      <div class="app-shell-content flex flex-1 flex-col min-w-0 w-full">
        <slot />
      </div>
    </SidebarInset>
    <OverlayScrollbar />
  </SidebarProvider>
</template>
