<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { extractionApi, graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton.vue'
import DashboardCourseWorkspace from '../components/app/DashboardCourseWorkspace.vue'
import PageHeader from '../components/app/PageHeader.vue'
import SectionCards from '../components/app/SectionCards.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { useCourseStore } from '../stores/course.store'
import { uiConfig } from '../design/tokens'
import type { ExtractionTask, GraphNode } from '../types'

const courseStore = useCourseStore()
const loading = ref(true)
const error = ref('')
const featuredNodes = ref<GraphNode[]>([])
const extractionTasks = ref<ExtractionTask[]>([])

const featuredCourse = computed(() => courseStore.featuredCourse)
const supportingCourses = computed(() => courseStore.coursesByKnowledgeSize.slice(1, 4))
const totalNodes = computed(() => courseStore.courses.reduce((sum, course) => sum + course.node_count, 0))
const totalRelations = computed(() => courseStore.courses.reduce((sum, course) => sum + course.relation_count, 0))
const totalResources = computed(() => courseStore.courses.reduce((sum, course) => sum + course.resource_count, 0))
const pendingTasks = computed(() => extractionTasks.value.filter((task) => task.status === 'pending' || task.status === 'running'))
const stats = computed(() => [
  { icon: 'book', label: '课程数量', value: courseStore.courseTotal },
  { icon: 'relation', label: '知识点数量', value: totalNodes.value },
  { icon: 'link', label: '知识关系数量', value: totalRelations.value },
  { icon: 'file', label: '学习资源数量', value: totalResources.value },
])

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

function taskTone(status: string): 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'completed') return 'success'
  if (status === 'failed') return 'danger'
  if (status === 'running') return 'info'
  return 'warning'
}

function taskLabel(status: string) {
  if (status === 'completed') return '已完成'
  if (status === 'failed') return '失败'
  if (status === 'running') return '抽取中'
  return '排队中'
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <PageHeader
          eyebrow="学习工作台"
          title="学习工作台"
          :description="featuredCourse
            ? `当前有 ${courseStore.courseTotal} 门课程，包含 ${totalNodes} 个知识点和 ${totalResources} 个学习资源。`
            : '创建第一门课程，开始构建真实的课程知识图谱。'"
        >
          <template
            v-if="featuredCourse"
            #actions
          >
            <Button
              as-child
              size="sm"
            >
              <RouterLink :to="`/courses/${featuredCourse.id}/${pendingTasks.length ? 'extraction' : 'resources'}`">
                <AppIcon
                  :name="pendingTasks.length ? 'extraction' : 'course'"
                  data-icon="inline-start"
                />
                {{ pendingTasks.length ? '查看抽取任务' : '进入主课程' }}
              </RouterLink>
            </Button>
            <Button
              as-child
              variant="outline"
              size="sm"
            >
              <RouterLink :to="`/courses/${featuredCourse.id}/resources`">
                <AppIcon
                  name="upload"
                  data-icon="inline-start"
                />
                导入资源
              </RouterLink>
            </Button>
          </template>
        </PageHeader>

        <ErrorState
          v-if="error"
          class="dashboard-error"
          :message="error"
          show-retry
          @retry="load"
        />
        <DashboardSkeleton v-else-if="loading" />

        <div
          v-else
          class="dashboard-stack dashboard-optimized-stack"
        >
          <EmptyState
            v-if="!courseStore.courseTotal"
            icon="course"
            title="还没有课程"
            description="创建课程并上传资源后，这里会显示真实的课程建设数据。"
          >
            <Button
              as-child
              size="sm"
            >
              <RouterLink to="/courses">
                <AppIcon
                  name="course"
                  data-icon="inline-start"
                />
                进入课程管理
              </RouterLink>
            </Button>
          </EmptyState>

          <template v-else>
            <SectionCards
              :items="stats"
              label="课程知识图谱概览"
            />

            <DashboardCourseWorkspace
              :featured-course="featuredCourse"
              :supporting-courses="supportingCourses"
            />

            <section class="dashboard-lower-grid">
              <Card class="dashboard-data-card dashboard-recent-panel">
                <CardHeader class="dashboard-data-card-header">
                  <div>
                    <CardDescription>最近访问 / 知识点预览</CardDescription>
                    <CardTitle>最近访问</CardTitle>
                  </div>
                  <Button
                    as-child
                    variant="ghost"
                    size="sm"
                  >
                    <RouterLink to="/search">
                      搜索知识
                      <AppIcon
                        name="next"
                        data-icon="inline-end"
                      />
                    </RouterLink>
                  </Button>
                </CardHeader>
                <CardContent class="dashboard-data-card-content">
                  <EmptyState
                    v-if="!featuredNodes.length"
                    icon="relation"
                    title="暂无正式知识点"
                    description="完成审核后，正式知识点会显示在这里。"
                  />
                  <div
                    v-else
                    class="recent-node-list"
                  >
                    <RouterLink
                      v-for="node in featuredNodes"
                      :key="node.id"
                      class="recent-node-link transition-colors hover:bg-muted/50"
                      :to="`/nodes/${node.node_id}`"
                    >
                      <span class="recent-node-row">
                        <span class="recent-node-icon"><AppIcon name="graph" /></span>
                        <span><strong>{{ node.label }}</strong><small>{{ node.chapter || node.type }}</small></span>
                        <AppIcon name="next" />
                      </span>
                    </RouterLink>
                  </div>
                </CardContent>
              </Card>
              <Card class="dashboard-data-card dashboard-task-panel">
                <CardHeader class="dashboard-data-card-header">
                  <div>
                    <CardDescription>当前工作状态</CardDescription>
                    <CardTitle>待处理任务</CardTitle>
                  </div>
                  <Button
                    v-if="featuredCourse"
                    as-child
                    variant="ghost"
                    size="sm"
                  >
                    <RouterLink :to="`/courses/${featuredCourse.id}/extraction`">
                      查看全部
                      <AppIcon
                        name="next"
                        data-icon="inline-end"
                      />
                    </RouterLink>
                  </Button>
                </CardHeader>
                <CardContent class="dashboard-data-card-content">
                  <EmptyState
                    v-if="!pendingTasks.length"
                    icon="extraction"
                    title="暂无抽取任务"
                    description="从课程资源发起抽取后，任务状态会显示在这里。"
                  />
                  <div
                    v-else
                    class="dashboard-task-list"
                  >
                    <RouterLink
                      v-for="task in pendingTasks"
                      :key="task.id"
                      class="dashboard-task-link transition-colors hover:bg-muted/50"
                      :to="`/courses/${task.course_id}/extraction`"
                    >
                      <span class="dashboard-task-row">
                        <span class="dashboard-task-icon"><AppIcon name="extraction" /></span>
                        <span><strong>抽取任务 #{{ task.id }}</strong><small>{{ task.candidate_node_count }} 个候选知识点 · {{ task.candidate_relation_count }} 个候选关系</small></span>
                        <StatusBadge
                          :value="taskLabel(task.status)"
                          :tone="taskTone(task.status)"
                        />
                      </span>
                    </RouterLink>
                  </div>
                  <dl class="dashboard-fact-list">
                    <div><dt>课程{{ ' ' }}</dt><dd>{{ courseStore.courseTotal }}</dd></div>
                    <div><dt>知识点</dt><dd>{{ totalNodes }}</dd></div>
                    <div><dt>关系</dt><dd>{{ totalRelations }}</dd></div>
                    <div><dt>待处理任务</dt><dd>{{ pendingTasks.length }}</dd></div>
                  </dl>
                  <p class="dashboard-data-note">
                    以上数字来自当前账号可访问的课程与抽取 API，不包含后端未提供的趋势或完成率推断。
                  </p>
                </CardContent>
              </Card>
            </section>
          </template>
        </div>
      </main>
    </MotionPage>
  </AppLayout>
</template>
