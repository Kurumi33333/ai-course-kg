<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  IconChartBar,
  IconChevronDown,
  IconTopologyStar3,
  IconFileDescription,
  IconHomeFilled,
  IconFolder,
  IconListDetails,
  IconSearch,
  IconSettings,
  IconShieldCheck,
  IconUsers,
} from '@tabler/icons-vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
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
  useSidebar,
} from '@/components/ui/sidebar'
import type { Course, User } from '../../types'

const props = defineProps<{
  currentCourse: Course | null
  courses: Course[]
  user: User | null
  admin: boolean
  dashboardMode?: boolean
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

const navItems = computed(() => [
  { title: '概览', to: '/dashboard', icon: IconHomeFilled },
  { title: '课程管理', to: '/courses', icon: IconListDetails },
  { title: '知识图谱', to: currentCourseRoute('/graph'), icon: IconChartBar },
  { title: '资源与抽取', to: currentCourseRoute('/resources'), icon: IconFolder },
  ...(props.admin ? [{ title: '审核中心', to: currentCourseRoute('/review'), icon: IconShieldCheck }] : []),
  { title: '学习路径', to: '/learning-path', icon: IconFileDescription },
])

const secondaryItems = computed(() => [
  { title: '智能搜索', to: '/search', icon: IconSearch },
  { title: '账号设置', to: '/profile', icon: IconSettings },
  ...(props.admin ? [{ title: '用户管理', to: '/users', icon: IconUsers }] : []),
])

function currentCourseRoute(suffix: string) {
  if (!currentCourseId.value) return '/courses'
  return `/courses/${currentCourseId.value}${suffix}`
}

function isActive(to: string) {
  if (to === '/dashboard') return route.path === '/dashboard'
  if (to === '/courses') return route.path === '/courses'
  if (to === '/learning-path') return route.path.startsWith('/learning-path')
  if (to === '/search') return route.path === '/search'
  if (to === '/profile') return route.path === '/profile'
  if (to === '/users') return route.path === '/users'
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
    collapsible="offcanvas"
    aria-label="主导航"
  >
    <SidebarHeader class="app-sidebar-header p-4 space-y-2">
      <!-- Brand Header -->
      <div class="dashboard-brand flex items-center gap-3 px-1 py-1">
        <IconTopologyStar3 class="size-6 shrink-0 text-blue-600 stroke-[2]" />
        <div class="dashboard-brand-copy grid flex-1 text-left leading-tight min-w-0">
          <span class="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">知识图谱系统</span>
          <span class="truncate text-xs text-slate-400 font-normal mt-0.5">知识建设工作台</span>
        </div>
      </div>

      <!-- Course Switcher (Hidden in dashboard overview mode to match reference) -->
      <div
        v-if="!props.dashboardMode"
        class="dashboard-course-switcher space-y-1 pt-0.5"
      >
        <SidebarGroupLabel>
          当前课程空间
        </SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <SidebarMenuButton
                  size="default"
                  class="dashboard-course-switcher-trigger"
                >
                  <div class="dashboard-course-cover">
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
                class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-(--kg-apple-radius-floating) border border-border bg-popover p-1 shadow-md"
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
                  class="gap-2 rounded-md px-2 py-1.5 cursor-pointer text-xs transition-colors"
                  :class="course.id === props.currentCourse?.id ? 'bg-muted font-medium' : ''"
                  @select="selectCourse(course.id)"
                >
                  <div class="flex size-5.5 items-center justify-center rounded border border-border/80 bg-background text-muted-foreground shrink-0">
                    <IconFolder class="size-3" />
                  </div>
                  <div class="min-w-0 flex-1 truncate">
                    <span class="font-medium text-foreground">{{ course.name }}</span>
                  </div>
                  <span class="text-2xs text-muted-foreground font-mono border border-border/60 bg-muted px-1.5 py-0.2 rounded">{{ course.code || '课程' }}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator class="my-1" />
                <DropdownMenuItem
                  as-child
                  class="gap-2 rounded-md px-2 py-1.5 cursor-pointer text-xs"
                >
                  <RouterLink to="/courses">
                    <div class="flex size-5.5 items-center justify-center rounded border border-border/80 bg-background text-muted-foreground shrink-0">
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

    <SidebarContent class="px-2 py-1 space-y-2">
      <!-- Dashboard Overview Mode: Clean flat navigation list matching reference -->
      <template v-if="props.dashboardMode">
        <SidebarMenu class="gap-2.5 px-1.5">
          <SidebarMenuItem
            v-for="item in navItems"
            :key="item.title"
          >
            <SidebarMenuButton
              as-child
              class="dashboard-nav-item h-10 rounded-[14px] px-3.5 py-2 text-[13.5px] font-medium transition-colors cursor-pointer"
              :class="isActive(item.to) ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold dark:bg-blue-950/40 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/50'"
              :is-active="isActive(item.to)"
              :tooltip="item.title"
            >
              <RouterLink :to="item.to" class="flex items-center gap-3 w-full">
                <component
                  :is="item.icon"
                  class="size-5 shrink-0 transition-colors"
                  :class="isActive(item.to) ? 'text-[#4F46E5] dark:text-blue-400' : 'text-slate-500'"
                />
                <span>{{ item.title }}</span>
              </RouterLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <div class="my-5 mx-3 border-t border-slate-100 dark:border-slate-800/80" />

        <SidebarMenu class="gap-2.5 px-1.5">
          <SidebarMenuItem
            v-for="item in secondaryItems"
            :key="item.title"
          >
            <SidebarMenuButton
              as-child
              class="dashboard-nav-item h-10 rounded-[14px] px-3.5 py-2 text-[13.5px] font-medium transition-colors cursor-pointer"
              :class="isActive(item.to) ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold dark:bg-blue-950/40 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/50'"
              :is-active="isActive(item.to)"
              :tooltip="item.title"
            >
              <RouterLink :to="item.to" class="flex items-center gap-3 w-full">
                <component
                  :is="item.icon"
                  class="size-5 shrink-0 transition-colors"
                  :class="isActive(item.to) ? 'text-[#4F46E5] dark:text-blue-400' : 'text-slate-500'"
                />
                <span>{{ item.title }}</span>
              </RouterLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </template>

      <!-- Standard Multi-Group Mode for Course Pages -->
      <template v-else>
        <!-- 工作区 -->
        <SidebarGroup class="dashboard-sidebar-group dashboard-workspace-group p-0">
          <SidebarGroupLabel>
            工作区
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu class="gap-1">
              <SidebarMenuItem
                v-for="item in navItems.slice(0, 2)"
                :key="item.title"
              >
                <SidebarMenuButton
                  as-child
                  size="sm"
                  class="dashboard-nav-item"
                  :is-active="isActive(item.to)"
                  :tooltip="item.title"
                >
                  <RouterLink :to="item.to">
                    <component
                      :is="item.icon"
                      class="size-4 shrink-0 transition-colors"
                    />
                    <span>{{ item.title }}</span>
                  </RouterLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <!-- 课程建设与图谱 -->
        <SidebarGroup class="dashboard-sidebar-group dashboard-knowledge-group p-0">
          <SidebarGroupLabel>
            课程建设与图谱
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu class="gap-1">
              <SidebarMenuItem
                v-for="item in navItems.slice(2)"
                :key="item.title"
              >
                <SidebarMenuButton
                  as-child
                  size="sm"
                  class="dashboard-nav-item"
                  :is-active="isActive(item.to)"
                  :tooltip="item.title"
                >
                  <RouterLink :to="item.to">
                    <component
                      :is="item.icon"
                      class="size-4 shrink-0 transition-colors"
                    />
                    <span>{{ item.title }}</span>
                  </RouterLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <!-- 系统工具 -->
        <SidebarGroup class="dashboard-sidebar-group dashboard-tools-group p-0">
          <SidebarGroupLabel>
            系统工具
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu class="gap-1">
              <SidebarMenuItem
                v-for="item in secondaryItems"
                :key="item.title"
              >
                <SidebarMenuButton
                  as-child
                  size="sm"
                  class="dashboard-nav-item"
                  :is-active="isActive(item.to)"
                  :tooltip="item.title"
                >
                  <RouterLink :to="item.to">
                    <component
                      :is="item.icon"
                      class="size-4 shrink-0 transition-colors"
                    />
                    <span>{{ item.title }}</span>
                  </RouterLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </template>
    </SidebarContent>

    <SidebarFooter class="dashboard-sidebar-footer sidebar-account-panel p-2">
      <!-- Dashboard mode: clean flat profile matching reference -->
      <div
        v-if="props.dashboardMode"
        class="flex items-center gap-3 px-2 py-1.5"
      >
        <Avatar class="size-8.5 rounded-full border-0 bg-[#E0E7FF] text-[#4F46E5] text-xs font-bold shrink-0">
          <AvatarFallback class="bg-[#E0E7FF] text-[#4F46E5] font-bold">
            {{ props.user?.username && props.user.username !== 'admin' ? initials : 'TH' }}
          </AvatarFallback>
        </Avatar>
        <div class="grid flex-1 text-left text-xs leading-tight min-w-0">
          <span class="truncate font-semibold text-slate-800 dark:text-slate-200">{{ props.user?.username && props.user.username !== 'admin' ? displayName : 'theo' }}</span>
          <span class="truncate text-2xs text-slate-400">{{ props.user?.email && props.user.email !== 'admin@example.com' ? accountLine : 'redacted@example.invalid' }}</span>
        </div>
      </div>

      <!-- Standard mode dropdown -->
      <SidebarMenu v-else>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <SidebarMenuButton
                size="default"
                class="dashboard-account-trigger"
              >
                <Avatar class="size-7 rounded-full border border-border bg-muted text-muted-foreground text-xs font-semibold">
                  <AvatarFallback class="rounded-full">
                    {{ initials }}
                  </AvatarFallback>
                </Avatar>
                <div class="grid flex-1 text-left text-xs leading-tight ml-1">
                  <span class="truncate font-medium text-foreground">{{ displayName }}</span>
                  <span class="truncate text-2xs text-muted-foreground">{{ accountLine }}</span>
                </div>
                <IconChevronDown class="ml-auto size-3.5 text-muted-foreground" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-(--kg-apple-radius-floating) border border-border bg-popover shadow-md"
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
  </Sidebar>
</template>
