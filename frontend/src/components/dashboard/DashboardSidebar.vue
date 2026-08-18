<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  IconChartBar,
  IconChevronDown,
  IconDashboard,
  IconFileDescription,
  IconFolder,
  IconInnerShadowTop,
  IconListDetails,
  IconSearch,
  IconSettings,
  IconShieldCheck,
  IconUsers,
} from '@tabler/icons-vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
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
  { title: '概览', to: '/dashboard', icon: IconDashboard },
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
    <SidebarHeader class="app-sidebar-header p-3 space-y-2">
      <!-- Brand Header -->
      <div class="flex items-center gap-2.5 px-1 py-0.5">
        <div class="flex size-7.5 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold shadow-xs">
          <IconInnerShadowTop class="size-4.5" />
        </div>
        <div class="grid flex-1 text-left leading-tight min-w-0">
          <span class="truncate text-xs font-bold tracking-tight text-foreground">课程知识图谱系统</span>
          <span class="truncate text-[10px] text-muted-foreground font-medium">Course Graph Studio</span>
        </div>
      </div>

      <!-- Course Switcher -->
      <div class="space-y-1 pt-0.5">
        <SidebarGroupLabel class="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 h-auto py-0.5">
          当前课程空间
        </SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <SidebarMenuButton
                  size="default"
                  class="sidebar-course-switcher w-full h-9 rounded-lg border border-sidebar-border bg-background/80 hover:bg-muted px-2 py-1.5 shadow-2xs transition-all duration-150 active:scale-[0.985]"
                >
                  <div class="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <IconFolder class="size-3.5 text-foreground" />
                  </div>
                  <div class="grid min-w-0 flex-1 text-left leading-tight ml-1.5">
                    <span class="truncate font-semibold text-xs text-foreground">{{ props.currentCourse?.name || '选择课程空间' }}</span>
                    <span class="truncate text-[10px] text-muted-foreground font-mono">{{ props.currentCourse?.code || '点击切换课程' }}</span>
                  </div>
                  <IconChevronDown class="ml-auto size-3.5 shrink-0 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-lg border border-border bg-popover p-1 shadow-md"
                align="start"
                :side="isMobile ? 'bottom' : 'right'"
                :side-offset="4"
              >
                <DropdownMenuLabel class="px-2 py-1 text-[11px] font-semibold text-muted-foreground">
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
                  <span class="text-[10px] text-muted-foreground font-mono border border-border/60 bg-muted px-1.5 py-0.2 rounded">{{ course.code || '课程' }}</span>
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
      <!-- 工作区 -->
      <SidebarGroup class="p-0">
        <SidebarGroupLabel class="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 h-auto py-0.5">
          工作区
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="space-y-0.5">
            <SidebarMenuItem
              v-for="item in navItems.slice(0, 2)"
              :key="item.title"
            >
              <SidebarMenuButton
                as-child
                :is-active="isActive(item.to)"
                :tooltip="item.title"
                class="h-8 rounded-lg px-2.5 text-xs font-medium transition-all duration-150 active:scale-[0.985]"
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
      <SidebarGroup class="p-0">
        <SidebarGroupLabel class="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 h-auto py-0.5">
          课程建设与图谱
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="space-y-0.5">
            <SidebarMenuItem
              v-for="item in navItems.slice(2)"
              :key="item.title"
            >
              <SidebarMenuButton
                as-child
                :is-active="isActive(item.to)"
                :tooltip="item.title"
                class="h-8 rounded-lg px-2.5 text-xs font-medium transition-all duration-150 active:scale-[0.985]"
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
      <SidebarGroup class="p-0">
        <SidebarGroupLabel class="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 h-auto py-0.5">
          系统工具
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="space-y-0.5">
            <SidebarMenuItem
              v-for="item in secondaryItems"
              :key="item.title"
            >
              <SidebarMenuButton
                as-child
                :is-active="isActive(item.to)"
                :tooltip="item.title"
                class="h-8 rounded-lg px-2.5 text-xs font-medium transition-all duration-150 active:scale-[0.985]"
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
    </SidebarContent>

    <SidebarFooter class="sidebar-account-panel border-t border-sidebar-border p-2">
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <SidebarMenuButton
                size="default"
                class="h-9 rounded-lg px-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground transition-all duration-150 active:scale-[0.985]"
              >
                <Avatar class="size-7 rounded-full border border-border bg-muted text-muted-foreground text-[11px] font-semibold">
                  <AvatarFallback class="rounded-full">
                    {{ initials }}
                  </AvatarFallback>
                </Avatar>
                <div class="grid flex-1 text-left text-xs leading-tight ml-1">
                  <span class="truncate font-medium text-foreground">{{ displayName }}</span>
                  <span class="truncate text-[10px] text-muted-foreground">{{ accountLine }}</span>
                </div>
                <IconChevronDown class="ml-auto size-3.5 text-muted-foreground" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-lg border border-border bg-popover shadow-md"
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
                    <span class="truncate text-[10px] text-muted-foreground">{{ accountLine }}</span>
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

