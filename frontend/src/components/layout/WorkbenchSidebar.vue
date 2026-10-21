<script setup lang="ts">
import { computed, type Component } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  ChartBar,
  FileText,
  Folder,
  Home,
  List,
  Settings,
  ShieldCheck,
  Users,
} from '@/components/icons/lucide-motion-adapter'
import AppBrandMark from '../primitives/AppBrandMark.vue'
import WorkbenchCourseSwitcher from './WorkbenchCourseSwitcher.vue'
import { PRODUCT_BRAND } from '../../lib/brand'
import {
  courseRouteSections,
  courseRoutes,
  getCourseRouteKind,
  parsePositiveRouteId,
  routePaths,
  routePresentation,
} from '../../lib/routes'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import type { Course } from '../../types'

interface NavItem {
  title: string
  to: string
  icon: Component
  courseScoped?: boolean
}

interface NavSection {
  id: string
  label?: string
  items: NavItem[]
}

const props = defineProps<{
  currentCourse: Course | null
  courses: Course[]
  admin: boolean
}>()

const route = useRoute()

const currentCourseId = computed(() => (
  parsePositiveRouteId(route.params.courseId)
  ?? props.currentCourse?.id
))
const activeCourseRouteKind = computed(() => getCourseRouteKind(route.path))

function currentCourseRoute(section: keyof typeof courseRouteSections) {
  if (!currentCourseId.value) return routePaths.courses
  return courseRoutes[section](currentCourseId.value)
}

const navSections = computed<NavSection[]>(() => [
  {
    id: 'main',
    items: [
      { title: routePresentation.dashboard.navigationLabel, to: routePaths.dashboard, icon: Home },
      { title: routePresentation.courses.navigationLabel, to: routePaths.courses, icon: List },
    ],
  },
  {
    id: 'knowledge',
    label: '课程建设与图谱',
    items: [
      { title: routePresentation.graph.navigationLabel, to: currentCourseRoute(courseRouteSections.graph), icon: ChartBar, courseScoped: true },
      { title: routePresentation.resources.navigationLabel, to: currentCourseRoute(courseRouteSections.resources), icon: Folder, courseScoped: true },
      ...(props.admin ? [{ title: routePresentation.review.navigationLabel, to: currentCourseRoute(courseRouteSections.review), icon: ShieldCheck, courseScoped: true }] : []),
      { title: routePresentation.learningPath.navigationLabel, to: routePaths.learningPath, icon: FileText },
    ],
  },
  {
    id: 'system',
    label: '系统工具',
    items: [
      { title: routePresentation.profile.navigationLabel, to: routePaths.profile, icon: Settings },
      ...(props.admin ? [{ title: routePresentation.users.navigationLabel, to: routePaths.users, icon: Users }] : []),
    ],
  },
])

function isActive(item: NavItem) {
  const to = item.to
  if (item.courseScoped && !currentCourseId.value) return false
  if (to === routePaths.dashboard || to === routePaths.courses) return route.path === to
  if (to === routePaths.profile || to === routePaths.users) return route.path === to
  if (to === routePaths.learningPath) {
    return route.path === routePaths.learningPath || route.path.startsWith(`${routePaths.learningPath}/`)
  }

  const targetCourseRouteKind = getCourseRouteKind(to)
  if (targetCourseRouteKind === courseRouteSections.graph) {
    return activeCourseRouteKind.value === courseRouteSections.graph
      || route.path.startsWith(`${routePaths.nodes}/`)
  }
  if (targetCourseRouteKind === courseRouteSections.resources) {
    return activeCourseRouteKind.value === courseRouteSections.resources
      || activeCourseRouteKind.value === courseRouteSections.extraction
  }
  if (targetCourseRouteKind === courseRouteSections.review) {
    return activeCourseRouteKind.value === courseRouteSections.review
  }
  return route.path === to
}

</script>

<template>
  <Sidebar
    class="dashboard-sidebar"
    variant="sidebar"
    collapsible="icon"
    aria-label="主导航"
  >
    <SidebarHeader class="app-sidebar-header">
      <!-- Brand Header with Collapse Button -->
      <div class="dashboard-brand">
        <div class="flex items-center gap-2 min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
          <div class="dashboard-brand-mark">
            <AppBrandMark class="size-5" />
          </div>
          <div class="dashboard-brand-copy grid flex-1 text-left leading-tight min-w-0">
            <span class="dashboard-brand-name truncate">{{ PRODUCT_BRAND.name }}</span>
            <span class="dashboard-brand-workspace truncate">{{ PRODUCT_BRAND.workspace }}</span>
          </div>
        </div>
        <SidebarTrigger
          class="sidebar-collapse-btn size-7 shrink-0 text-muted-foreground rounded-(--kg-radius-signature) group-data-[collapsible=icon]:mx-auto cursor-pointer"
          title="收起/展开侧边栏"
        />
      </div>

      <WorkbenchCourseSwitcher
        :current-course="props.currentCourse"
        :courses="props.courses"
      />
    </SidebarHeader>

    <SidebarContent>
      <!-- Unified Declarative Navigation Sections -->
      <SidebarGroup
        v-for="section in navSections"
        :key="section.id"
        :class="[
          'dashboard-sidebar-group',
          section.label ? 'dashboard-sidebar-labeled-group' : 'dashboard-sidebar-primary-group',
        ]"
      >
        <SidebarGroupLabel
          v-if="section.label"
          class="group-data-[collapsible=icon]:hidden select-none"
        >
          {{ section.label }}
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="px-0.5">
            <SidebarMenuItem
              v-for="item in section.items"
              :key="item.to"
            >
              <SidebarMenuButton
                as-child
                size="lg"
                class="dashboard-nav-item cursor-pointer"
                :is-active="isActive(item)"
                :tooltip="item.title"
              >
                <RouterLink
                  :to="item.to"
                  class="flex items-center gap-2.5 w-full"
                >
                  <span
                    class="dashboard-nav-icon-shell shrink-0"
                    aria-hidden="true"
                  >
                    <component
                      :is="item.icon"
                      class="dashboard-nav-icon shrink-0"
                    />
                  </span>
                  <span class="group-data-[collapsible=icon]:hidden truncate">{{ item.title }}</span>
                </RouterLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarRail />
  </Sidebar>
</template>
