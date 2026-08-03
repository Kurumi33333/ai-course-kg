<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton.vue'
import FirstUseGuide from '../components/onboarding/FirstUseGuide.vue'
import CourseSummaryRow from '../components/course/CourseSummaryRow.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppMetricStrip from '../components/primitives/AppMetricStrip.vue'
import AppTextLink from '../components/primitives/AppTextLink.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { GraphNode } from '../types'

const auth = useAuthStore()
const courseStore = useCourseStore()
const loading = ref(true)
const error = ref('')
const featuredNodes = ref<GraphNode[]>([])

const totalNodes = computed(() => courseStore.courses.reduce((sum, course) => sum + course.node_count, 0))
const totalRelations = computed(() => courseStore.courses.reduce((sum, course) => sum + course.relation_count, 0))
const totalResources = computed(() => courseStore.courses.reduce((sum, course) => sum + course.resource_count, 0))
const stats = computed(() => [
  { icon: 'book', label: '我的课程', value: courseStore.courses.length },
  { icon: 'check', label: '知识点', value: totalNodes.value },
  { icon: 'relation', label: '知识关系', value: totalRelations.value },
  { icon: 'file', label: '学习资源', value: totalResources.value },
])
const featuredCourses = computed(() => courseStore.coursesByKnowledgeSize.slice(0, 3))

async function load() {
  loading.value = true
  error.value = ''
  try {
    await courseStore.loadCourses()
    const first = courseStore.featuredCourse
    if (first) featuredNodes.value = (await graphApi.graph(first.id)).nodes.slice(0, 6)
  } catch (err) { error.value = errorText(err) } finally { loading.value = false }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="dashboard-page-container">
        <header class="dashboard-header">
          <div class="dashboard-heading">
            <h1>欢迎回来，{{ auth.user?.username || '同学' }}</h1>
            <p>查看课程建设进度，继续完善课程知识图谱。</p>
          </div>
        </header>

        <ErrorState
          v-if="error"
          class="dashboard-error"
          :message="error"
        />
        <DashboardSkeleton v-else-if="loading" />

        <div
          v-else
          class="dashboard-stack"
        >
          <FirstUseGuide
            v-if="!courseStore.courses.length"
            :admin="auth.isAdmin"
          />
          <template v-else>
            <AppMetricStrip
              :items="stats"
              label="学习概览"
            />

            <section class="dashboard-workspace-grid">
              <section class="dashboard-course-section">
                <header class="dashboard-section-heading">
                  <div>
                    <h2>我的课程</h2>
                    <p>按知识规模展示重点课程</p>
                  </div>
                  <AppTextLink
                    to="/courses"
                    label="查看全部课程"
                  >
                    查看全部
                  </AppTextLink>
                </header>
                <EmptyState
                  v-if="!featuredCourses.length"
                  title="暂无课程"
                  description="课程创建后会显示在这里。"
                />
                <div
                  v-else
                  class="dashboard-course-list"
                >
                  <CourseSummaryRow
                    v-for="course in featuredCourses"
                    :key="course.id"
                    :course="course"
                  />
                </div>
              </section>

              <aside class="dashboard-knowledge-panel">
                <header class="dashboard-section-heading">
                  <div>
                    <h2>知识预览</h2>
                    <p>{{ courseStore.featuredCourse?.name || '当前课程' }}</p>
                  </div>
                </header>
                <EmptyState
                  v-if="!featuredNodes.length"
                  title="暂无知识点"
                  description="Review 后的知识点会显示在这里。"
                />
                <div
                  v-else
                  class="recent-node-list"
                >
                  <AppCardLink
                    v-for="node in featuredNodes"
                    :key="node.id"
                    class="recent-node-link"
                    :to="`/nodes/${node.node_id}`"
                    :label="`打开知识点${node.label}`"
                  >
                    <span class="recent-node-row">
                      <span class="recent-node-icon"><AppIcon name="graph" /></span>
                      <span><strong>{{ node.label }}</strong><small>{{ node.chapter || node.type }}</small></span>
                      <AppIcon name="next" />
                    </span>
                  </AppCardLink>
                </div>
                <div class="dashboard-panel-footer">
                  <AppTextLink
                    to="/search"
                    label="查看全部知识点"
                  >
                    查看全部知识点
                  </AppTextLink>
                </div>
              </aside>
            </section>
          </template>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
