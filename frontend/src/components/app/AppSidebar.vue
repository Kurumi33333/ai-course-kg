<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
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
} from '@/components/ui/sidebar'
import type { Course } from '../../types'
import CourseSwitcher from './CourseSwitcher.vue'
import AppIcon from '../primitives/AppIcon.vue'

const props = defineProps<{
  currentCourse: Course | null
  courses: Course[]
  admin: boolean
  displayName: string
  accountLine: string
  initials: string
}>()

const emit = defineEmits<{
  logout: []
}>()

const route = useRoute()
const router = useRouter()

type NavItem = { key: string; label: string; to: string; icon: string }

const navSections = computed(() => [
  {
    label: '工作台',
    items: [
      { key: 'dashboard', label: '概览', to: '/dashboard', icon: 'home' },
      { key: 'courses', label: '课程管理', to: '/courses', icon: 'course' },
    ] satisfies NavItem[],
  },
  {
    label: props.currentCourse ? `当前课程 · ${props.currentCourse.name}` : '当前课程',
    items: [
      { key: 'graph', label: '知识图谱', to: currentCourseRoute('/graph'), icon: 'relation' },
      { key: 'resource', label: '资源与抽取', to: currentCourseRoute('/resources'), icon: 'resource' },
      { key: 'review', label: '审核中心', to: currentCourseRoute('/review'), icon: 'userCheck' },
      { key: 'learning', label: '学习路径', to: '/learning-path', icon: 'path' },
    ] satisfies NavItem[],
  },
  {
    label: '工具与账号',
    items: [
      { key: 'search', label: '智能搜索', to: '/search', icon: 'search' },
      { key: 'profile', label: '账号设置', to: '/profile', icon: 'users' },
      ...(props.admin ? [{ key: 'users', label: '用户管理', to: '/users', icon: 'userCheck' }] : []),
    ] satisfies NavItem[],
  },
])

function currentCourseRoute(suffix: string) {
  const courseId = route.params.courseId || props.currentCourse?.id || props.courses[0]?.id
  if (!courseId) return '/courses'
  return `/courses/${courseId}${suffix}`
}

function isActive(key: string) {
  if (key === 'dashboard') return route.path === '/dashboard'
  if (key === 'courses') return route.path === '/courses'
  if (key === 'graph') return route.path.includes('/graph') || route.path.startsWith('/nodes/')
  if (key === 'resource') return route.path.endsWith('/resources') || route.path.endsWith('/extraction')
  if (key === 'review') return route.path.includes('/review')
  if (key === 'learning') return route.path.startsWith('/learning-path')
  if (key === 'search') return route.path === '/search'
  if (key === 'profile') return route.path === '/profile'
  if (key === 'users') return route.path === '/users'
  return false
}

function selectCourse(courseId: number) {
  void router.push(`/courses/${courseId}`)
}
</script>

<template>
  <Sidebar
    collapsible="icon"
    aria-label="主导航"
  >
    <SidebarHeader class="app-sidebar-header">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            as-child
            size="lg"
            tooltip="课程知识图谱系统"
          >
            <RouterLink
              to="/dashboard"
              class="app-brand"
            >
              <span class="app-brand-mark"><AppIcon name="relation" /></span>
              <span class="app-brand-copy">课程知识图谱系统</span>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <CourseSwitcher
            :current-course="props.currentCourse"
            :courses="props.courses"
            @select="selectCourse"
          />
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup
        v-for="section in navSections"
        :key="section.label"
      >
        <SidebarGroupLabel>{{ section.label }}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem
              v-for="item in section.items"
              :key="item.key"
            >
              <SidebarMenuButton
                as-child
                :is-active="isActive(item.key)"
                :tooltip="item.label"
              >
                <RouterLink :to="item.to">
                  <AppIcon :name="item.icon" />
                  <span>{{ item.label }}</span>
                </RouterLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter class="app-sidebar-footer">
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <SidebarMenuButton
                size="lg"
                class="app-sidebar-user"
                tooltip="打开个人中心菜单"
              >
                <Avatar class="size-8">
                  <AvatarFallback>{{ props.initials }}</AvatarFallback>
                </Avatar>
                <span class="app-sidebar-user-copy">
                  <strong>{{ props.displayName }}</strong>
                  <small>{{ props.accountLine }}</small>
                </span>
                <AppIcon
                  name="more"
                  class="app-sidebar-user-more"
                />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="start"
              class="w-64"
            >
              <DropdownMenuLabel>
                <div class="flex flex-col gap-1">
                  <span>{{ props.displayName }}</span>
                  <span class="text-muted-foreground text-xs font-normal">{{ props.accountLine }}</span>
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
