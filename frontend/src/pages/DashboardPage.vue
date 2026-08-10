<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { IconFileDescription } from '@tabler/icons-vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import DashboardActivityTable from '../components/dashboard/DashboardActivityTable.vue'
import DashboardCourseOverview from '../components/dashboard/DashboardCourseOverview.vue'
import DashboardSectionCards from '../components/dashboard/DashboardSectionCards.vue'
import DashboardSidebar from '../components/dashboard/DashboardSidebar.vue'
import DashboardSiteHeader from '../components/dashboard/DashboardSiteHeader.vue'
import { extractionApi, graphApi } from '../api'
import { errorText } from '../api/client'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import { uiConfig } from '../design/tokens'
import type { ExtractionTask, GraphNode } from '../types'

const router = useRouter()
const auth = useAuthStore()
const courseStore = useCourseStore()
const loading = ref(true)
const error = ref('')
const featuredNodes = ref<GraphNode[]>([])
const extractionTasks = ref<ExtractionTask[]>([])

const featuredCourse = computed(() => courseStore.featuredCourse)
const pendingTasks = computed(() => extractionTasks.value.filter((task) => task.status === 'pending' || task.status === 'running'))
const totalNodes = computed(() => courseStore.courses.reduce((sum, course) => sum + course.node_count, 0))
const totalRelations = computed(() => courseStore.courses.reduce((sum, course) => sum + course.relation_count, 0))
const totalResources = computed(() => courseStore.courses.reduce((sum, course) => sum + course.resource_count, 0))

const sectionCards = computed(() => [
  {
    label: '课程数量',
    value: courseStore.courseTotal,
    detail: '当前可访问',
  },
  {
    label: '知识点数量',
    value: totalNodes.value,
    detail: '已确认',
  },
  {
    label: '知识关系',
    value: totalRelations.value,
    detail: '已建立',
  },
  {
    label: '学习资源',
    value: totalResources.value,
    detail: '可用于抽取',
  },
])

const accountName = computed(() => auth.user?.username || '当前用户')
const accountLine = computed(() => auth.user?.email || '课程知识图谱系统')
const initials = computed(() => accountName.value.slice(0, 1).toUpperCase())

async function load() {
  loading.value = true
  error.value = ''
  try {
    await courseStore.loadAllCourses()
    const course = courseStore.featuredCourse
    if (!course) {
      featuredNodes.value = []
      extractionTasks.value = []
      return
    }

    const [graph, taskPage] = await Promise.all([
      graphApi.graph(course.id),
      extractionApi.list(course.id),
    ])
    featuredNodes.value = graph.nodes.slice(0, uiConfig.dashboardNodeLimit)
    extractionTasks.value = taskPage.items
      .filter((task) => task.status === 'pending' || task.status === 'running')
      .slice(0, uiConfig.dashboardTaskLimit)
  } catch (caught) {
    error.value = errorText(caught)
  } finally {
    loading.value = false
  }
}

function logout() {
  auth.logout()
  void router.push('/login')
}

onMounted(load)
</script>

<template>
  <SidebarProvider
    data-dashboard-01-business
    :style="{
      '--sidebar-width': 'calc(var(--spacing) * 72)',
      '--header-height': 'calc(var(--spacing) * 12)',
    }"
  >
    <DashboardSidebar
      :current-course="featuredCourse"
      :courses="courseStore.courses"
      :user="auth.user"
      :admin="auth.isAdmin"
      @logout="logout"
    />
    <SidebarInset>
      <DashboardSiteHeader
        :course-id="featuredCourse?.id"
        :display-name="accountName"
        :account-line="accountLine"
        :initials="initials"
        :admin="auth.isAdmin"
        @logout="logout"
      />
      <div class="flex flex-1 flex-col">
        <div class="@container/main flex flex-1 flex-col gap-2">
          <div class="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
            <Alert
              v-if="error"
              variant="destructive"
              class="mx-4 lg:mx-6"
            >
              <AlertTitle>加载 Dashboard 失败</AlertTitle>
              <AlertDescription class="flex items-center justify-between gap-4">
                <span>{{ error }}</span>
                <Button
                  variant="outline"
                  size="sm"
                  @click="load"
                >
                  重试
                </Button>
              </AlertDescription>
            </Alert>

            <template v-if="loading">
              <div class="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
                <Skeleton
                  v-for="index in 4"
                  :key="index"
                  class="h-32 rounded-xl"
                />
              </div>
              <div class="px-4 lg:px-6">
                <Skeleton class="h-[424px] w-full rounded-xl" />
              </div>
            </template>

            <template v-else-if="featuredCourse">
              <DashboardSectionCards :items="sectionCards" />
              <div class="px-4 lg:px-6">
                <DashboardCourseOverview
                  :course="featuredCourse"
                  :resource-count="featuredCourse.resource_count"
                  :node-count="featuredCourse.node_count"
                  :relation-count="featuredCourse.relation_count"
                  :pending-task-count="pendingTasks.length"
                />
              </div>
              <DashboardActivityTable
                :nodes="featuredNodes"
                :tasks="pendingTasks"
                :course-id="featuredCourse.id"
              />
            </template>

            <Empty
              v-else
              class="mx-4 min-h-64 lg:mx-6"
            >
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <IconFileDescription />
                </EmptyMedia>
                <EmptyTitle>还没有课程</EmptyTitle>
                <EmptyDescription>创建课程并上传资源后，这里会显示真实的课程建设数据。</EmptyDescription>
              </EmptyHeader>
              <Button
                as-child
                size="sm"
              >
                <RouterLink to="/courses">
                  进入课程管理
                </RouterLink>
              </Button>
            </Empty>
          </div>
        </div>
      </div>
    </SidebarInset>
  </SidebarProvider>
</template>
