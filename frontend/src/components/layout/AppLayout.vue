<script setup lang="ts">
import { AnimatePresence, motion } from 'motion-v'
import { computed, onMounted, ref, watch } from 'vue'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { motionTokens } from '../../design/motion'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth.store'
import { useCourseStore } from '../../stores/course.store'
import AppAvatar from '../primitives/AppAvatar.vue'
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
const reducedMotion = useReducedMotion()

const currentCourseName = computed(() => courseStore.currentCourse?.name || courseStore.featuredCourse?.name || '选择课程')
const pageTitle = computed(() => {
  if (route.path === '/dashboard') return '学习工作台'
  if (route.path === '/courses') return '课程管理'
  if (route.path.includes('/graph')) return '知识图谱'
  if (route.path.startsWith('/courses/')) return '课程资源'
  if (route.path.startsWith('/learning-path')) return '学习路径'
  if (route.path === '/search') return '全局搜索'
  if (route.path.startsWith('/nodes/')) return '知识点详情'
  if (route.path === '/profile') return '账号设置'
  if (route.path === '/users') return '用户管理'
  return '知识工作台'
})
const navSections = computed(() => [
  {
    label: '工作台',
    context: undefined,
    items: [
      { key: 'dashboard', label: '概览', to: '/dashboard', icon: 'home' },
      { key: 'courses', label: '全部课程', to: '/courses', icon: 'course' },
    ],
  },
  {
    label: '当前课程',
    context: currentCourseName.value,
    items: [
      { key: 'resource', label: '资料与抽取', to: currentCourseRoute('', '#resources'), icon: 'resource' },
      { key: 'graph', label: '知识图谱', to: currentCourseRoute('/graph'), icon: 'relation' },
      { key: 'learning', label: '学习路径', to: '/learning-path', icon: 'path' },
    ],
  },
  {
    label: '工具',
    context: undefined,
    items: [
      { key: 'search', label: '全局搜索', to: '/search', icon: 'search' },
      { key: 'profile', label: '账号设置', to: '/profile', icon: 'users' },
      ...(auth.isAdmin ? [{ key: 'users', label: '用户管理', to: '/users', icon: 'userCheck' }] : []),
    ],
  },
])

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
  if (key === 'resource') return /^\/courses\/[^/]+$/.test(route.path) || /^\/courses\/[^/]+\/review\/[^/]+$/.test(route.path)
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
    <AppClickable
      v-if="sidebarOpen"
      class="sidebar-backdrop"
      label="关闭导航"
      @click="sidebarOpen = false"
    />
    <aside
      class="app-sidebar"
      :class="{ 'is-open': sidebarOpen }"
    >
      <RouterLink
        to="/dashboard"
        class="side-logo"
      >
        <span class="side-logo-mark"><AppIcon
          name="relation"
          :size="30"
        /></span>
        <span class="side-logo-text">课程知识图谱系统</span>
      </RouterLink>
      <nav
        class="side-nav"
        aria-label="主导航"
      >
        <section
          v-for="section in navSections"
          :key="section.label"
          class="side-nav-section"
        >
          <header class="side-nav-section-header">
            <span>{{ section.label }}</span>
            <small v-if="section.context">{{ section.context }}</small>
          </header>
          <RouterLink
            v-for="item in section.items"
            :key="item.key"
            :to="item.to"
            class="side-nav-link"
            :class="{ 'is-active': isActive(item.key) }"
            :title="item.label"
          >
            <AppIcon
              :name="item.icon"
              :size="20"
            />
            <span>{{ item.label }}</span>
          </RouterLink>
        </section>
      </nav>
      <div class="side-account-wrap">
        <AppClickable
          class="side-user-card"
          mode="card"
          :expanded="userMenuOpen"
          @click="userMenuOpen = !userMenuOpen"
        >
          <AppAvatar :name="displayName" />
          <span class="side-user-copy">
            <strong>{{ displayName }}</strong>
            <small>{{ accountLine }}</small>
          </span>
          <AppIcon
            name="chevronDown"
            :size="16"
          />
        </AppClickable>
        <AnimatePresence>
          <motion.div
            v-if="userMenuOpen"
            class="account-menu"
            :initial="reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 4 }"
            :animate="reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }"
            :exit="reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 4 }"
            :transition="reducedMotion
              ? { duration: motionTokens.duration.fast, ease: motionTokens.easing.standard }
              : motionTokens.spring.snappy"
          >
            <AppButton
              class="w-full"
              icon="logout"
              variant="ghost"
              @click="logout"
            >
              退出登录
            </AppButton>
          </motion.div>
        </AnimatePresence>
      </div>
    </aside>

    <main class="app-main">
      <header class="app-topbar">
        <AppIconButton
          class="mobile-menu-button"
          icon="menu"
          label="打开导航"
          @click="sidebarOpen = true"
        />
        <span class="topbar-context">{{ pageTitle }}</span>
        <RouterLink
          v-if="!hideTopSearch"
          class="top-search"
          to="/search"
        >
          <AppIcon
            name="search"
            :size="20"
          />
          <span>搜索知识点、课程、资源、学习路径...</span>
        </RouterLink>
        <div class="topbar-actions">
          <AppAvatarLink
            to="/profile"
            :name="displayName"
            label="打开个人中心"
          />
        </div>
      </header>
      <slot />
    </main>
  </div>
</template>
