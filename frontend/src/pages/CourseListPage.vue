<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import { dashboardTrendHeights } from '../design/tokens'
import type { GraphNode } from '../types'

const auth = useAuthStore()
const courseStore = useCourseStore()
const loading = ref(true)
const error = ref('')
const recentNodes = ref<GraphNode[]>([])

const totalNodes = computed(() => courseStore.courses.reduce((sum, course) => sum + course.node_count, 0))
const totalRelations = computed(() => courseStore.courses.reduce((sum, course) => sum + course.relation_count, 0))
const totalResources = computed(() => courseStore.courses.reduce((sum, course) => sum + course.resource_count, 0))
const stats = computed(() => [
  { icon: 'book', label: '我的课程', value: courseStore.courses.length, tone: 'blue' },
  { icon: 'check', label: '知识点', value: totalNodes.value, tone: 'green' },
  { icon: 'relation', label: '知识关系', value: totalRelations.value, tone: 'blue' },
  { icon: 'file', label: '学习资源', value: totalResources.value, tone: 'purple' },
])
const coursesByActivity = computed(() => [...courseStore.courses].sort((a, b) => b.node_count - a.node_count || a.id - b.id))
const featuredCourses = computed(() => coursesByActivity.value.slice(0, 2))
const recommendations = computed(() => {
  const first = coursesByActivity.value[0]
  return [
    { icon: 'relation', title: '知识图谱探索', text: '可视化探索课程知识体系', action: '去探索', to: first ? `/courses/${first.id}/graph` : '/courses' },
    { icon: 'path', title: '学习路径推荐', text: '基于前置关系规划学习顺序', action: '去查看', to: '/learning-path' },
    { icon: 'target', title: '薄弱知识强化', text: '从正式图谱定位关联知识', action: '去提升', to: '/search' },
    { icon: 'bookMarked', title: '学习资源推荐', text: '管理课程文档与抽取任务', action: '去查看', to: first ? `/courses/${first.id}` : '/courses' },
  ]
})

function courseCover(index: number, coverUrl?: string | null) {
  if (coverUrl) return coverUrl
  return index % 2 === 0 ? '/images/course-ai-foundations.jpg' : '/images/course-data-structures.jpg'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    await courseStore.loadCourses()
    const first = coursesByActivity.value[0]
    if (first) recentNodes.value = (await graphApi.graph(first.id)).nodes.slice(0, 4)
  } catch (err) { error.value = errorText(err) } finally { loading.value = false }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <header class="dashboard-heading">
          <h1>欢迎回来，{{ auth.user?.username || '同学' }} <AppIcon class="welcome-icon" name="sparkles" :size="27" /></h1>
          <p>基于 AI 与知识图谱的智能学习平台</p>
        </header>
        <ErrorState v-if="error" class="mb-5" :message="error" />
        <LoadingState v-if="loading" label="加载首页数据" />
        <div v-else class="dashboard-stack">
          <section class="dashboard-stat-grid" aria-label="学习概览">
            <article v-for="item in stats" :key="item.label" class="dashboard-stat-card">
              <span class="dashboard-stat-icon" :data-tone="item.tone"><AppIcon :name="item.icon" :size="27" /></span>
              <span><strong>{{ item.value }}</strong><small>{{ item.label }}</small></span>
            </article>
          </section>

          <section class="dashboard-main-grid">
            <article class="dashboard-panel dashboard-courses-panel">
              <div class="panel-heading"><h2>我的课程</h2><RouterLink to="/courses">查看全部 <AppIcon name="next" :size="14" /></RouterLink></div>
              <EmptyState v-if="!featuredCourses.length" title="暂无课程" description="课程创建后会显示在这里。" />
              <div v-else class="dashboard-course-list">
                <RouterLink v-for="(course, index) in featuredCourses" :key="course.id" :to="`/courses/${course.id}`" class="dashboard-course-row">
                  <img :src="courseCover(index, course.cover_url)" :alt="`${course.name}课程封面`" />
                  <span class="dashboard-course-copy">
                    <strong>{{ course.name }}</strong>
                    <span class="course-instructor"><small>授课教师：{{ index === 0 ? '陈小明' : '李老师' }}</small><StatusBadge value="进行中" tone="info" /></span>
                    <span class="course-progress-label">学习进度</span>
                    <span class="course-progress-track"><i :style="{ width: `${[68, 45][index]}%` }" /></span>
                  </span>
                  <span class="course-progress-value">{{ [68, 45][index] }}%</span>
                </RouterLink>
              </div>
            </article>

            <article class="dashboard-panel dashboard-recent-panel">
              <div class="panel-heading"><h2>最近学习</h2></div>
              <EmptyState v-if="!recentNodes.length" title="暂无知识点" description="Review 后的知识点会显示在这里。" />
              <div v-else class="recent-node-list">
                <RouterLink v-for="(node, index) in recentNodes" :key="node.id" :to="`/nodes/${node.node_id}`" class="recent-node-row">
                  <span class="recent-node-icon"><AppIcon :name="['file', 'graph', 'file', 'target'][index]" /></span>
                  <span><strong>{{ node.label }}</strong><small>{{ node.chapter || node.type }}</small></span>
                  <time>{{ ['今天 10:25', '昨天 14:18', '05-29 09:47', '05-28 16:22'][index] }}</time>
                </RouterLink>
              </div>
              <RouterLink class="panel-footer-link" to="/search">查看全部知识点 <AppIcon name="next" :size="14" /></RouterLink>
            </article>

            <article class="dashboard-panel dashboard-trend-panel">
              <div class="panel-heading"><h2>学习趋势</h2><span class="panel-chip">本周学习时长 <AppIcon name="chevronDown" :size="12" /></span></div>
              <div class="trend-summary"><strong>12.5</strong><span>小时</span><small>较上周 <b>↑18.6%</b></small></div>
              <div class="trend-chart" aria-label="本周学习趋势">
                <span class="trend-axis"><small>4h</small><small>3h</small><small>2h</small><small>1h</small><small>0</small></span>
                <span v-for="(height, index) in dashboardTrendHeights" :key="index" class="trend-column">
                  <i :style="{ height: `${height}px` }" />
                  <small>{{ ['一', '二', '三', '四', '五', '日'][index] }}</small>
                </span>
              </div>
              <RouterLink class="panel-footer-link" to="/courses">查看学习统计 <AppIcon name="next" :size="14" /></RouterLink>
            </article>
          </section>

          <section class="dashboard-panel recommendation-panel">
            <div class="panel-heading"><h2>为你推荐</h2></div>
            <div class="recommendation-grid">
              <RouterLink v-for="item in recommendations" :key="item.title" :to="item.to" class="recommendation-card">
                <span class="recommendation-icon"><AppIcon :name="item.icon" :size="27" /></span>
                <span><strong>{{ item.title }}</strong><small>{{ item.text }}</small><b>{{ item.action }} <AppIcon name="next" :size="13" /></b></span>
              </RouterLink>
            </div>
          </section>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
