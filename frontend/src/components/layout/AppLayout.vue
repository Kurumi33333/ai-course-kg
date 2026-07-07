<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth.store'
import AppButton from '../primitives/AppButton.vue'
import SolarIcon from '../primitives/SolarIcon.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const navItems = computed(() => [
  { key: 'dashboard', label: '首页', to: '/dashboard', icon: 'home' },
  { key: 'courses', label: '课程管理', to: '/courses', icon: 'course' },
  { key: 'graph', label: '知识图谱', to: currentCourseRoute('/graph'), icon: 'relation' },
  { key: 'resource', label: '资源管理', to: currentCourseRoute(''), icon: 'resource' },
  { key: 'extraction', label: '抽取任务', to: currentCourseRoute(''), icon: 'extraction' },
  { key: 'learning', label: '学习路径', to: '/learning-path', icon: 'path' },
  { key: 'search', label: '搜索', to: '/search', icon: 'search' },
  { key: 'users', label: '个人中心', to: auth.isAdmin ? '/users' : '/dashboard', icon: 'users' },
] as const)

const initials = computed(() => auth.user?.username?.slice(0, 1).toUpperCase() || 'U')

function currentCourseRoute(suffix: string) {
  const courseId = route.params.courseId
  if (!courseId) return '/courses'
  return `/courses/${courseId}${suffix}`
}

function isActive(item: (typeof navItems.value)[number]) {
  if (item.key === 'dashboard') return route.path === '/dashboard'
  if (item.key === 'courses') return route.path === '/courses'
  if (item.key === 'graph') return /^\/courses\/[^/]+\/graph$/.test(route.path)
  if (item.key === 'resource') return /^\/courses\/[^/]+$/.test(route.path)
  if (item.key === 'extraction') return /^\/courses\/[^/]+\/review\/[^/]+$/.test(route.path)
  if (item.key === 'learning') return route.path === '/learning-path'
  if (item.key === 'search') return route.path === '/search'
  if (item.key === 'users') return route.path === '/users'
  return false
}

function logout() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <div class="app-shell">
    <aside class="app-sidebar">
      <RouterLink to="/dashboard" class="side-logo">
        <SolarIcon class="logo-mark" name="relation" :size="34" />
        <span>课程知识图谱系统</span>
      </RouterLink>
      <nav class="side-nav">
        <RouterLink
          v-for="item in navItems"
          :key="item.label"
          :to="item.to"
          class="side-nav-link"
          :class="{ 'is-active': isActive(item) }"
        >
          <SolarIcon :name="item.icon" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>
      <div class="side-user-card">
        <div class="avatar">{{ initials }}</div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-bold">{{ auth.user?.role === 'admin' ? '管理员' : auth.user?.username || '张同学' }}</p>
          <p class="truncate text-xs text-[var(--kg-muted-foreground)]">{{ auth.user?.role === 'admin' ? 'admin' : '学号：20231001' }}</p>
        </div>
        <AppButton icon="logout" variant="ghost" size="icon" @click="logout" />
      </div>
    </aside>
    <main class="app-main">
      <div class="app-topbar">
        <div class="top-search">
          <SolarIcon name="search" />
          <span class="text-sm">搜索知识点、课程、资源、学习路径...</span>
        </div>
        <div class="top-icon-btn">
          <SolarIcon name="bell" />
          <span class="notify-dot">8</span>
        </div>
        <div class="top-icon-btn"><SolarIcon name="help" /></div>
        <div class="avatar">{{ initials }}</div>
      </div>
      <slot />
    </main>
  </div>
</template>
