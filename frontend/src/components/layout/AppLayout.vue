<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import AppSidebar from '../app/AppSidebar.vue'
import SiteHeader from '../app/SiteHeader.vue'
import { useAuthStore } from '../../stores/auth.store'
import { useCourseStore } from '../../stores/course.store'

const props = defineProps<{ hideTopSearch?: boolean }>()
const auth = useAuthStore()
const courseStore = useCourseStore()
const route = useRoute()
const router = useRouter()

const currentCourse = computed(() => courseStore.currentCourse || courseStore.featuredCourse)
const pageTitle = computed(() => {
  if (route.path === '/dashboard') return '概览'
  if (route.path === '/courses') return '课程管理'
  if (route.path.includes('/graph')) return '知识图谱'
  if (route.path.includes('/review')) return '审核中心'
  if (route.path.includes('/resources') || route.path.includes('/extraction')) return '资源与抽取'
  if (route.path.startsWith('/courses/')) return '课程详情'
  if (route.path.startsWith('/learning-path')) return '学习路径'
  if (route.path === '/search') return '智能搜索'
  if (route.path.startsWith('/nodes/')) return '知识点详情'
  if (route.path === '/profile') return '账号设置'
  if (route.path === '/users') return '用户管理'
  return '知识工作台'
})
const contextLabel = computed(() => route.path === '/dashboard' ? '知识工作台' : currentCourse.value?.name || '课程知识图谱')
const displayName = computed(() => auth.user?.username || '当前用户')
const accountLine = computed(() => auth.user?.email || (auth.user ? (auth.isAdmin ? '管理员' : '学习者') : '当前会话'))
const initials = computed(() => displayName.value.trim().slice(0, 2).toUpperCase() || 'U')

function logout() {
  auth.logout()
  void router.push('/login')
}

onMounted(async () => {
  if (courseStore.courseTotal === 0 || courseStore.courses.length < courseStore.courseTotal) {
    try {
      await courseStore.loadAllCourses()
    } catch {
      // Page-level states own API error presentation.
    }
  }
  const routeCourseId = Number(route.params.courseId)
  if (routeCourseId > 0 && courseStore.currentCourse?.id !== routeCourseId) {
    try {
      await courseStore.loadCourse(routeCourseId)
    } catch {
      // Page-level states own API error presentation.
    }
  }
})
</script>

<template>
  <SidebarProvider class="app-shell">
    <AppSidebar
      :current-course="currentCourse"
      :courses="courseStore.courses"
      :admin="auth.isAdmin"
      :display-name="displayName"
      :account-line="accountLine"
      :initials="initials"
      @logout="logout"
    />
    <SidebarInset class="app-main">
      <div class="app-shell-frame">
        <SiteHeader
          :page-title="pageTitle"
          :context-label="contextLabel"
          :hide-top-search="props.hideTopSearch"
          :course-id="currentCourse?.id"
          :display-name="displayName"
          :account-line="accountLine"
          :initials="initials"
          @logout="logout"
        />
        <div class="app-shell-content">
          <slot />
        </div>
      </div>
    </SidebarInset>
  </SidebarProvider>
</template>
