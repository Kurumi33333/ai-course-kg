<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth.store'
import { useCourseStore } from '../../stores/course.store'
import AppButton from '../primitives/AppButton.vue'
import AppAvatarLink from '../primitives/AppAvatarLink.vue'
import AppClickable from '../primitives/AppClickable.vue'
import AppIcon from '../primitives/AppIcon.vue'
import AppIconButton from '../primitives/AppIconButton.vue'

const auth = useAuthStore()
const courseStore = useCourseStore()
defineProps<{ hideTopSearch?: boolean }>()
const route = useRoute()
const router = useRouter()
const sidebarOpen = ref(false)
const userMenuOpen = ref(false)

const navItems = computed(() => [
  { key: 'dashboard', label: '首页', to: '/dashboard', icon: 'home' },
  { key: 'courses', label: '课程管理', to: '/courses', icon: 'course' },
  { key: 'graph', label: '知识图谱', to: currentCourseRoute('/graph'), icon: 'relation' },
  { key: 'resource', label: '资源管理', to: currentCourseRoute('', '#resources'), icon: 'resource' },
  { key: 'extraction', label: '抽取任务', to: currentCourseRoute('', '#extraction'), icon: 'extraction' },
  { key: 'learning', label: '学习路径', to: '/learning-path', icon: 'path' },
  { key: 'search', label: '搜索', to: '/search', icon: 'search' },
  { key: 'profile', label: '个人中心', to: '/profile', icon: 'users' },
  ...(auth.isAdmin ? [{ key: 'users', label: '用户管理', to: '/users', icon: 'userCheck' }] : []),
] as const)

const displayName = computed(() => auth.user?.username || '张同学')
const accountLine = computed(() => auth.user?.email || '未绑定邮箱')

function currentCourseRoute(suffix: string, hash = '') {
  const courseId = route.params.courseId
    || courseStore.currentCourse?.id
    || courseStore.courses.find((course) => course.node_count > 0 || course.resource_count > 0)?.id
    || courseStore.courses[0]?.id
  if (!courseId) return '/courses'
  return `/courses/${courseId}${suffix}${hash}`
}

function isActive(key: string) {
  if (key === 'dashboard') return route.path === '/dashboard'
  if (key === 'courses') return route.path === '/courses'
  if (key === 'graph') return /^\/courses\/[^/]+\/graph$/.test(route.path) || route.path.startsWith('/nodes/')
  if (key === 'resource') return /^\/courses\/[^/]+$/.test(route.path) && route.hash !== '#extraction'
  if (key === 'extraction') return (/^\/courses\/[^/]+$/.test(route.path) && route.hash === '#extraction') || /^\/courses\/[^/]+\/review\/[^/]+$/.test(route.path)
  if (key === 'learning') return route.path.startsWith('/learning-path')
  if (key === 'search') return route.path === '/search'
  if (key === 'profile') return route.path === '/profile'
  if (key === 'users') return route.path === '/users'
  return false
}

function logout() {
  auth.logout()
  router.push('/login')
}

watch(() => route.fullPath, () => {
  sidebarOpen.value = false
  userMenuOpen.value = false
})

onMounted(async () => {
  if (courseStore.courses.length) return
  try {
    await courseStore.loadCourses()
  } catch {
    // Page-level states own API error presentation.
  }
})
</script>

<template>
  <div class="app-shell">
    <AppClickable v-if="sidebarOpen" class="sidebar-backdrop" label="关闭导航" @click="sidebarOpen = false" />
    <aside class="app-sidebar" :class="{ 'is-open': sidebarOpen }">
      <RouterLink to="/dashboard" class="side-logo">
        <span class="side-logo-mark"><AppIcon name="relation" :size="30" /></span>
        <span class="side-logo-text">课程知识图谱系统</span>
      </RouterLink>
      <nav class="side-nav" aria-label="主导航">
        <RouterLink
          v-for="item in navItems"
          :key="item.key"
          :to="item.to"
          class="side-nav-link"
          :class="{ 'is-active': isActive(item.key) }"
          :title="item.label"
        >
          <AppIcon :name="item.icon" :size="21" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>
      <div class="side-account-wrap">
        <AppClickable class="side-user-card" mode="card" :expanded="userMenuOpen" @click="userMenuOpen = !userMenuOpen">
          <img class="avatar" src="/images/student-avatar.jpg" alt="用户头像" />
          <span class="side-user-copy">
            <strong>{{ displayName }}</strong>
            <small>{{ accountLine }}</small>
          </span>
          <AppIcon name="chevronDown" :size="16" />
        </AppClickable>
        <div v-if="userMenuOpen" class="account-menu">
          <AppButton class="w-full" icon="logout" variant="ghost" @click="logout">退出登录</AppButton>
        </div>
      </div>
    </aside>

    <main class="app-main">
      <header class="app-topbar">
        <AppIconButton class="mobile-menu-button" icon="menu" label="打开导航" @click="sidebarOpen = true" />
        <RouterLink v-if="!hideTopSearch" class="top-search" to="/search">
          <AppIcon name="search" :size="20" />
          <span>搜索知识点、课程、资源、学习路径...</span>
        </RouterLink>
        <div class="topbar-actions">
          <span class="top-action-wrap">
            <AppIconButton icon="bell" label="通知" />
            <span class="notify-dot">8</span>
          </span>
          <AppIconButton icon="help" label="帮助" />
          <AppAvatarLink to="/profile" src="/images/student-avatar.jpg" label="打开个人中心" />
        </div>
      </header>
      <slot />
    </main>
  </div>
</template>
