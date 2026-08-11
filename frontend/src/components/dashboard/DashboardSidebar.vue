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
  { title: '审核中心', to: currentCourseRoute('/review'), icon: IconShieldCheck },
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
    variant="sidebar"
    collapsible="offcanvas"
    class="dashboard-reference-sidebar"
    aria-label="主导航"
  >
    <SidebarHeader class="dashboard-sidebar-header">
      <div class="dashboard-sidebar-brand">
        <div class="dashboard-sidebar-brand-mark">
          <IconInnerShadowTop />
        </div>
        <span>课程知识图谱系统</span>
      </div>
      <div class="dashboard-sidebar-course">
        <span class="dashboard-sidebar-course-label">当前课程</span>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <SidebarMenuButton
                  size="lg"
                  class="dashboard-sidebar-course-switcher data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <div class="grid min-w-0 flex-1 text-left leading-tight">
                    <span class="truncate font-semibold">{{ props.currentCourse?.name || '当前课程空间' }}</span>
                    <span class="truncate text-sm text-muted-foreground">{{ props.currentCourse?.code || '选择课程' }}</span>
                  </div>
                  <IconChevronDown class="ml-auto size-4 shrink-0" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                align="start"
                :side="isMobile ? 'bottom' : 'right'"
                :side-offset="4"
              >
                <DropdownMenuLabel class="text-xs text-muted-foreground">
                  当前课程
                </DropdownMenuLabel>
                <DropdownMenuItem
                  v-for="course in props.courses"
                  :key="course.id"
                  class="gap-2 p-2"
                  @select="selectCourse(course.id)"
                >
                  <div class="flex size-6 items-center justify-center rounded-sm border">
                    <IconFolder class="size-3.5 shrink-0" />
                  </div>
                  <span class="truncate">{{ course.name }}</span>
                  <span class="ml-auto text-xs text-muted-foreground">{{ course.code || '课程' }}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  as-child
                  class="gap-2 p-2"
                >
                  <RouterLink to="/courses">
                    <div class="flex size-6 items-center justify-center rounded-md border bg-transparent">
                      <IconListDetails class="size-4" />
                    </div>
                    <span class="font-medium text-muted-foreground">管理课程</span>
                  </RouterLink>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </div>
    </SidebarHeader>

    <SidebarContent class="dashboard-sidebar-content">
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem
              v-for="item in navItems"
              :key="item.title"
            >
              <SidebarMenuButton
                as-child
                :is-active="isActive(item.to)"
                :tooltip="item.title"
              >
                <RouterLink :to="item.to">
                  <component :is="item.icon" />
                  <span>{{ item.title }}</span>
                </RouterLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarGroup class="mt-auto">
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem
              v-for="item in secondaryItems"
              :key="item.title"
            >
              <SidebarMenuButton
                as-child
                :is-active="isActive(item.to)"
                :tooltip="item.title"
              >
                <RouterLink :to="item.to">
                  <component :is="item.icon" />
                  <span>{{ item.title }}</span>
                </RouterLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter class="dashboard-sidebar-footer">
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <SidebarMenuButton
                size="lg"
                class="dashboard-sidebar-user data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <Avatar class="size-10 rounded-full grayscale">
                  <AvatarFallback class="rounded-full">
                    {{ initials }}
                  </AvatarFallback>
                </Avatar>
                <div class="grid flex-1 text-left text-sm leading-tight">
                  <span class="truncate font-medium">{{ displayName }}</span>
                  <span class="truncate text-xs text-muted-foreground">{{ accountLine }}</span>
                </div>
                <IconChevronDown class="ml-auto size-4" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-lg"
              :side="isMobile ? 'bottom' : 'right'"
              :side-offset="4"
              align="end"
            >
              <DropdownMenuLabel class="p-0 font-normal">
                <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar class="size-8 rounded-lg">
                    <AvatarFallback class="rounded-lg">
                      {{ initials }}
                    </AvatarFallback>
                  </Avatar>
                  <div class="grid flex-1 text-left text-sm leading-tight">
                    <span class="truncate font-medium">{{ displayName }}</span>
                    <span class="truncate text-xs text-muted-foreground">{{ accountLine }}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem as-child>
                  <RouterLink to="/profile">
                    账号设置
                  </RouterLink>
                </DropdownMenuItem>
                <DropdownMenuItem @select="emit('logout')">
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
