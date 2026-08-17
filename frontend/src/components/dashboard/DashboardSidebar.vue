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
    <SidebarHeader class="app-sidebar-header p-4 space-y-3">
      <!-- Brand Header -->
      <div class="flex items-center gap-3 px-1 py-0.5">
        <div class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold shadow-xs">
          <IconInnerShadowTop class="size-5" />
        </div>
        <div class="grid flex-1 text-left leading-tight min-w-0">
          <span class="truncate text-sm font-bold tracking-tight text-foreground">课程知识图谱系统</span>
          <span class="truncate text-[11px] text-muted-foreground font-medium">Course Graph Studio</span>
        </div>
      </div>

      <!-- Course Switcher -->
      <div class="space-y-1.5 pt-1">
        <SidebarGroupLabel class="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
          当前课程空间
        </SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <SidebarMenuButton
                  size="lg"
                  class="sidebar-course-switcher w-full rounded-xl border border-sidebar-border bg-background/80 hover:bg-muted p-2.5 shadow-2xs transition-all duration-150 active:scale-[0.985]"
                >
                  <div class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <IconFolder class="size-4 text-foreground" />
                  </div>
                  <div class="grid min-w-0 flex-1 text-left leading-tight ml-1">
                    <span class="truncate font-semibold text-xs text-foreground">{{ props.currentCourse?.name || '选择课程空间' }}</span>
                    <span class="truncate text-[11px] text-muted-foreground font-mono">{{ props.currentCourse?.code || '点击切换课程' }}</span>
                  </div>
                  <IconChevronDown class="ml-auto size-4 shrink-0 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                class="w-(--reka-dropdown-menu-trigger-width) min-w-60 rounded-xl border border-border bg-popover p-1.5 shadow-md"
                align="start"
                :side="isMobile ? 'bottom' : 'right'"
                :side-offset="6"
              >
                <DropdownMenuLabel class="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                  所有课程空间 ({{ props.courses.length }})
                </DropdownMenuLabel>
                <DropdownMenuItem
                  v-for="course in props.courses"
                  :key="course.id"
                  class="gap-2.5 rounded-lg p-2 cursor-pointer transition-colors"
                  :class="course.id === props.currentCourse?.id ? 'bg-muted font-medium' : ''"
                  @select="selectCourse(course.id)"
                >
                  <div class="flex size-6 items-center justify-center rounded-md border border-border/80 bg-background text-muted-foreground">
                    <IconFolder class="size-3.5" />
                  </div>
                  <div class="min-w-0 flex-1 truncate text-xs">
                    <span class="font-medium text-foreground">{{ course.name }}</span>
                  </div>
                  <span class="text-[10px] text-muted-foreground font-mono border border-border/60 bg-muted px-1.5 py-0.2 rounded">{{ course.code || '课程' }}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator class="my-1" />
                <DropdownMenuItem
                  as-child
                  class="gap-2.5 rounded-lg p-2 cursor-pointer text-xs"
                >
                  <RouterLink to="/courses">
                    <div class="flex size-6 items-center justify-center rounded-md border border-border/80 bg-background text-muted-foreground">
                      <IconListDetails class="size-3.5" />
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

    <SidebarContent class="px-3 py-2 space-y-4">
      <SidebarGroup>
        <SidebarGroupLabel class="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
          工作区
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="space-y-1">
            <SidebarMenuItem
              v-for="item in navItems.slice(0, 2)"
              :key="item.title"
            >
              <SidebarMenuButton
                as-child
                :is-active="isActive(item.to)"
                :tooltip="item.title"
                class="rounded-xl px-3 py-2 text-xs font-medium transition-all duration-150 active:scale-[0.985]"
              >
                <RouterLink :to="item.to">
                  <component
                    :is="item.icon"
                    class="size-4 text-muted-foreground group-data-[active=true]:text-sidebar-accent-foreground"
                  />
                  <span>{{ item.title }}</span>
                </RouterLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarGroup>
        <SidebarGroupLabel class="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
          课程建设与图谱
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="space-y-1">
            <SidebarMenuItem
              v-for="item in navItems.slice(2)"
              :key="item.title"
            >
              <SidebarMenuButton
                as-child
                :is-active="isActive(item.to)"
                :tooltip="item.title"
                class="rounded-xl px-3 py-2 text-xs font-medium transition-all duration-150 active:scale-[0.985]"
              >
                <RouterLink :to="item.to">
                  <component
                    :is="item.icon"
                    class="size-4 text-muted-foreground group-data-[active=true]:text-sidebar-accent-foreground"
                  />
                  <span>{{ item.title }}</span>
                </RouterLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarGroup class="mt-auto">
        <SidebarGroupLabel class="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
          系统工具
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="space-y-1">
            <SidebarMenuItem
              v-for="item in secondaryItems"
              :key="item.title"
            >
              <SidebarMenuButton
                as-child
                :is-active="isActive(item.to)"
                :tooltip="item.title"
                class="rounded-xl px-3 py-2 text-xs font-medium transition-all duration-150 active:scale-[0.985]"
              >
                <RouterLink :to="item.to">
                  <component
                    :is="item.icon"
                    class="size-4 text-muted-foreground group-data-[active=true]:text-sidebar-accent-foreground"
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
                size="lg"
                class="rounded-lg hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground transition-all duration-150 active:scale-[0.985]"
              >
                <Avatar class="size-8 rounded-full border border-border bg-muted text-muted-foreground text-xs font-semibold">
                  <AvatarFallback class="rounded-full">
                    {{ initials }}
                  </AvatarFallback>
                </Avatar>
                <div class="grid flex-1 text-left text-xs leading-tight">
                  <span class="truncate font-medium text-foreground">{{ displayName }}</span>
                  <span class="truncate text-[11px] text-muted-foreground">{{ accountLine }}</span>
                </div>
                <IconChevronDown class="ml-auto size-4 text-muted-foreground" />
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
                  <Avatar class="size-8 rounded-full border border-border bg-muted text-muted-foreground text-xs font-semibold">
                    <AvatarFallback class="rounded-full">
                      {{ initials }}
                    </AvatarFallback>
                  </Avatar>
                  <div class="grid flex-1 text-left text-xs leading-tight">
                    <span class="truncate font-semibold text-foreground">{{ displayName }}</span>
                    <span class="truncate text-[11px] text-muted-foreground">{{ accountLine }}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  as-child
                  class="cursor-pointer"
                >
                  <RouterLink to="/profile">
                    账号设置
                  </RouterLink>
                </DropdownMenuItem>
                <DropdownMenuItem
                  class="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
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
