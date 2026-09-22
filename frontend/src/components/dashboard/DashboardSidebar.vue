<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { Component } from 'vue'
import {
  IconChartBar,
  IconChevronDown,
  IconTopologyStar3,
  IconFileDescription,
  IconFolder,
  IconHome,
  IconListDetails,
  IconSearch,
  IconSettings,
  IconShieldCheck,
  IconUsers,
} from '@tabler/icons-vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { vSmoothCorner } from '@/directives/smoothCorner'
import CourseCover from '../course/CourseCover.vue'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import type { Course, User } from '../../types'

interface NavItem {
  title: string
  to: string
  icon: Component
}

interface NavSection {
  id: string
  label?: string
  items: NavItem[]
}

const props = defineProps<{
  currentCourse: Course | null
  courses: Course[]
  user: User | null
  admin: boolean
}>()

const emit = defineEmits<{
  logout: []
}>()

const route = useRoute()
const router = useRouter()
const { isMobile } = useSidebar()

const displayName = computed(() => props.user?.username || '当前用户')
const accountLine = computed(() => props.user?.email || '课程知识图谱系统')
const initials = computed(() => displayName.value.slice(0, 1).toUpperCase())
const currentCourseId = computed(() => Number(route.params.courseId) || props.currentCourse?.id || props.courses[0]?.id)

function currentCourseRoute(suffix: string) {
  if (!currentCourseId.value) return '/courses'
  return `/courses/${currentCourseId.value}${suffix}`
}

const navSections = computed<NavSection[]>(() => [
  {
    id: 'main',
    items: [
      { title: '概览', to: '/dashboard', icon: IconHome },
      { title: '课程管理', to: '/courses', icon: IconListDetails },
    ],
  },
  {
    id: 'knowledge',
    label: '课程建设与图谱',
    items: [
      { title: '知识图谱', to: currentCourseRoute('/graph'), icon: IconChartBar },
      { title: '资源与抽取', to: currentCourseRoute('/resources'), icon: IconFolder },
      ...(props.admin ? [{ title: '审核中心', to: currentCourseRoute('/review'), icon: IconShieldCheck }] : []),
      { title: '学习路径', to: '/learning-path', icon: IconFileDescription },
    ],
  },
  {
    id: 'system',
    label: '系统工具',
    items: [
      { title: '智能搜索', to: '/search', icon: IconSearch },
      { title: '账号设置', to: '/profile', icon: IconSettings },
      ...(props.admin ? [{ title: '用户管理', to: '/users', icon: IconUsers }] : []),
    ],
  },
])

function isActive(to: string) {
  if (to === '/dashboard' || to === '/courses') return route.path === to
  if (to === '/search' || to === '/profile' || to === '/users') return route.path === to
  if (to === '/learning-path') return route.path.startsWith('/learning-path')
  if (to.includes('/graph')) return route.path.includes('/graph') || route.path.startsWith('/nodes/')
  if (to.includes('/resources')) return route.path.includes('/resources') || route.path.includes('/extraction')
  if (to.includes('/review')) return route.path.includes('/review')
  return route.path.includes(to.split('/').pop() || '')
}

function selectCourse(courseId: number) {
  void router.push(`/courses/${courseId}`)
}
</script>

<template>
  <Sidebar
    class="dashboard-sidebar border-r border-sidebar-border bg-sidebar"
    variant="sidebar"
    collapsible="icon"
    aria-label="主导航"
  >
    <SidebarHeader class="app-sidebar-header px-3 pt-3 pb-2.5 border-b border-border/40 group-data-[collapsible=icon]:p-2">
      <!-- Brand Header with Collapse Button -->
      <div class="dashboard-brand flex items-center justify-between gap-2 px-1 py-0.5">
        <div class="flex items-center gap-2.5 min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
          <IconTopologyStar3 class="size-5 shrink-0 text-(--dashboard-shell-accent) stroke-[2]" />
          <div class="dashboard-brand-copy grid flex-1 text-left leading-tight min-w-0">
            <span class="truncate text-[13.5px] font-bold tracking-tight text-foreground">知识图谱系统</span>
            <span class="truncate text-[11px] text-muted-foreground font-normal mt-0.5">知识建设工作台</span>
          </div>
        </div>
        <SidebarTrigger
          class="sidebar-collapse-btn size-7 shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-(--kg-apple-radius-compact) transition-colors group-data-[collapsible=icon]:mx-auto cursor-pointer"
          title="收起/展开侧边栏"
        />
      </div>

      <!-- Course Switcher (Streamlined without redundant label) -->
      <div class="dashboard-course-switcher mt-2 group-data-[collapsible=icon]:hidden">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <SidebarMenuButton
                  size="default"
                  class="dashboard-course-switcher-trigger cursor-pointer"
                >
                  <div
                    v-smooth-corner
                    class="dashboard-course-cover dashboard-course-cover--brand shrink-0"
                  >
                    <CourseCover
                      v-if="props.currentCourse"
                      :course="props.currentCourse"
                      class="object-cover"
                    />
                    <IconFolder
                      v-else
                      class="size-4 text-muted-foreground"
                    />
                  </div>
                  <div class="grid min-w-0 flex-1 text-left leading-tight ml-1.5">
                    <span class="truncate font-semibold text-xs text-foreground">{{ props.currentCourse?.name || '选择课程空间' }}</span>
                    <span class="truncate text-2xs text-muted-foreground font-mono">{{ props.currentCourse?.code || '点击切换课程' }}</span>
                  </div>
                  <IconChevronDown class="ml-auto size-3.5 shrink-0 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-(--kg-apple-radius-surface) border border-border bg-popover p-1 shadow-md"
                align="start"
                :side="isMobile ? 'bottom' : 'right'"
                :side-offset="4"
              >
                <DropdownMenuLabel class="px-2 py-1 text-xs font-semibold text-muted-foreground">
                  所有课程空间 ({{ props.courses.length }})
                </DropdownMenuLabel>
                <DropdownMenuItem
                  v-for="course in props.courses"
                  :key="course.id"
                  class="gap-2 rounded-(--kg-apple-radius-compact) px-2 py-1.5 cursor-pointer text-xs transition-colors"
                  :class="course.id === props.currentCourse?.id ? 'bg-muted font-medium' : ''"
                  @select="selectCourse(course.id)"
                >
                  <div class="flex size-5.5 items-center justify-center rounded-(--kg-apple-radius-compact) border border-border/80 bg-background text-muted-foreground shrink-0">
                    <IconFolder class="size-3" />
                  </div>
                  <div class="min-w-0 flex-1 truncate">
                    <span class="font-medium text-foreground">{{ course.name }}</span>
                  </div>
                  <span class="text-2xs text-muted-foreground font-mono border border-border/60 bg-muted px-1.5 py-0.2 rounded-(--kg-apple-radius-compact)">{{ course.code || '课程' }}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator class="my-1" />
                <DropdownMenuItem
                  as-child
                  class="gap-2 rounded-(--kg-apple-radius-compact) px-2 py-1.5 cursor-pointer text-xs"
                >
                  <RouterLink to="/courses">
                    <div class="flex size-5.5 items-center justify-center rounded-(--kg-apple-radius-compact) border border-border/80 bg-background text-muted-foreground shrink-0">
                      <IconListDetails class="size-3" />
                    </div>
                    <span class="font-medium text-foreground">进入课程管理中心</span>
                  </RouterLink>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </div>
    </SidebarHeader>

    <SidebarContent class="px-2 py-2 space-y-2">
      <!-- Unified Declarative Navigation Sections -->
      <SidebarGroup
        v-for="section in navSections"
        :key="section.id"
        :class="[
          'dashboard-sidebar-group p-0',
          section.label ? 'dashboard-sidebar-labeled-group' : 'dashboard-sidebar-primary-group',
        ]"
      >
        <SidebarGroupLabel
          v-if="section.label"
          class="group-data-[collapsible=icon]:hidden text-[11px] font-medium text-muted-foreground/80 px-2.5 py-0.5 select-none"
        >
          {{ section.label }}
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="gap-0.5 px-0.5">
            <SidebarMenuItem
              v-for="item in section.items"
              :key="item.to"
            >
              <SidebarMenuButton
                as-child
                class="dashboard-nav-item h-[34px] rounded-(--kg-apple-radius-control) px-2.5 text-[13px] font-medium transition-colors cursor-pointer"
                :is-active="isActive(item.to)"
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
                      class="dashboard-nav-icon size-4 shrink-0 transition-colors"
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

    <SidebarFooter class="dashboard-sidebar-footer sidebar-account-panel p-2 border-t border-border/40">
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <SidebarMenuButton
                size="default"
                class="dashboard-account-trigger h-[34px] group-data-[collapsible=icon]:justify-center cursor-pointer"
              >
                <Avatar class="size-6.5 rounded-full border border-border bg-muted text-muted-foreground text-2xs font-semibold shrink-0">
                  <AvatarFallback class="rounded-full">
                    {{ initials }}
                  </AvatarFallback>
                </Avatar>
                <div class="grid flex-1 text-left text-xs leading-tight ml-1 min-w-0 group-data-[collapsible=icon]:hidden">
                  <span class="truncate font-medium text-foreground">{{ displayName }}</span>
                  <span class="truncate text-[11px] text-muted-foreground">{{ accountLine }}</span>
                </div>
                <IconChevronDown class="ml-auto size-3.5 text-muted-foreground group-data-[collapsible=icon]:hidden" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-(--kg-apple-radius-surface) border border-border bg-popover shadow-md"
              :side="isMobile ? 'bottom' : 'right'"
              :side-offset="4"
              align="end"
            >
              <DropdownMenuLabel class="p-0 font-normal">
                <div class="flex items-center gap-2.5 px-2 py-2 text-left text-sm">
                  <Avatar class="size-7.5 rounded-full border border-border bg-muted text-muted-foreground text-xs font-semibold">
                    <AvatarFallback class="rounded-full">
                      {{ initials }}
                    </AvatarFallback>
                  </Avatar>
                  <div class="grid flex-1 text-left text-xs leading-tight">
                    <span class="truncate font-semibold text-foreground">{{ displayName }}</span>
                    <span class="truncate text-2xs text-muted-foreground">{{ accountLine }}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  as-child
                  class="cursor-pointer text-xs"
                >
                  <RouterLink to="/profile">
                    账号设置
                  </RouterLink>
                </DropdownMenuItem>
                <DropdownMenuItem
                  class="cursor-pointer text-xs text-destructive focus:text-destructive focus:bg-destructive/10"
                  @select="emit('logout')"
                >
                  退出登录
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
    <SidebarRail />
  </Sidebar>
</template>
