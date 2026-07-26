<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppTextLink from '../components/primitives/AppTextLink.vue'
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
const featuredCourses = computed(() => courseStore.coursesByActivity.slice(0, 2))

function courseCover(index: number, coverUrl?: string | null) {
  if (coverUrl) return coverUrl
  return index % 2 === 0 ? '/images/course-ai-foundations.jpg' : '/images/course-data-structures.jpg'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    await courseStore.loadCourses()
    const first = courseStore.featuredCourse
    if (first) recentNodes.value = (await graphApi.graph(first.id)).nodes.slice(0, 4)
  } catch (err) { error.value = errorText(err) } finally { loading.value = false }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="dashboard-page-container">
        <header class="dashboard-hero">
          <div class="dashboard-heading">
            <span class="dashboard-eyebrow"><AppIcon name="sparkles" :size="15" /> 学习工作台</span>
            <h1>欢迎回来，{{ auth.user?.username || '同学' }}</h1>
            <p>从上次停下的地方继续，保持你的学习节奏。</p>
          </div>
          <AppCardLink
            v-if="featuredCourses[0]"
            class="dashboard-resume-card"
            :to="`/courses/${featuredCourses[0].id}`"
            :label="`继续学习${featuredCourses[0].name}`"
          >
            <span class="dashboard-resume-icon"><AppIcon name="play" :size="19" /></span>
            <span>
              <small>继续学习</small>
              <strong>{{ featuredCourses[0].name }}</strong>
            </span>
            <AppIcon name="next" :size="17" />
          </AppCardLink>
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

          <section class="dashboard-workspace-grid">
            <article class="dashboard-panel dashboard-courses-panel">
              <div class="panel-heading">
                <div><span class="panel-kicker">重点</span><h2>我的课程</h2></div>
                <AppTextLink to="/courses" label="查看全部课程">查看全部</AppTextLink>
              </div>
              <EmptyState v-if="!featuredCourses.length" title="暂无课程" description="课程创建后会显示在这里。" />
              <div v-else class="dashboard-course-list">
                <AppCardLink
                  v-for="(course, index) in featuredCourses"
                  :key="course.id"
                  class="dashboard-course-link"
                  :to="`/courses/${course.id}`"
                  :label="`打开课程${course.name}`"
                >
                  <article class="dashboard-course-row">
                    <img :src="courseCover(index, course.cover_url)" :alt="`${course.name}课程封面`" />
                    <span class="dashboard-course-copy">
                      <span class="dashboard-course-title">
                        <strong>{{ course.name }}</strong>
                        <StatusBadge value="进行中" tone="info" />
                      </span>
                      <small>授课教师：{{ index === 0 ? '陈小明' : '李老师' }}</small>
                      <span class="course-progress-copy">
                        <span>学习进度</span>
                        <strong>{{ [68, 45][index] }}%</strong>
                      </span>
                      <span class="course-progress-track"><i :style="{ width: `${[68, 45][index]}%` }" /></span>
                    </span>
                    <span class="dashboard-course-open"><AppIcon name="next" :size="16" /></span>
                  </article>
                </AppCardLink>
              </div>
            </article>

            <article class="dashboard-panel dashboard-recent-panel">
              <div class="panel-heading"><div><span class="panel-kicker">动态</span><h2>最近学习</h2></div></div>
              <EmptyState v-if="!recentNodes.length" title="暂无知识点" description="Review 后的知识点会显示在这里。" />
              <div v-else class="recent-node-list">
                <AppCardLink
                  v-for="(node, index) in recentNodes"
                  :key="node.id"
                  class="recent-node-link"
                  :to="`/nodes/${node.node_id}`"
                  :label="`打开知识点${node.label}`"
                >
                  <span class="recent-node-row">
                    <span class="recent-node-icon"><AppIcon :name="['file', 'graph', 'file', 'target'][index]" /></span>
                    <span><strong>{{ node.label }}</strong><small>{{ node.chapter || node.type }}</small></span>
                    <time>{{ ['今天 10:25', '昨天 14:18', '05-29 09:47', '05-28 16:22'][index] }}</time>
                  </span>
                </AppCardLink>
              </div>
              <div class="dashboard-panel-footer">
                <AppTextLink to="/search" label="查看全部知识点">查看全部知识点</AppTextLink>
              </div>
            </article>

            <article class="dashboard-panel dashboard-trend-panel">
              <div class="panel-heading">
                <div><span class="panel-kicker">本周</span><h2>学习趋势</h2></div>
                <span class="panel-chip">学习时长 <AppIcon name="chevronDown" :size="12" /></span>
              </div>
              <div class="trend-layout">
                <div class="trend-summary"><strong>12.5</strong><span>小时</span><small>较上周 <b>↑18.6%</b></small></div>
                <div class="trend-chart" aria-label="本周学习趋势">
                  <span class="trend-axis"><small>4h</small><small>3h</small><small>2h</small><small>1h</small><small>0</small></span>
                  <span v-for="(height, index) in dashboardTrendHeights" :key="index" class="trend-column">
                    <i :style="{ height: `${height}px` }" />
                    <small>{{ ['一', '二', '三', '四', '五', '日'][index] }}</small>
                  </span>
                </div>
              </div>
              <div class="dashboard-panel-footer">
                <AppTextLink to="/courses" label="查看学习统计">查看学习统计</AppTextLink>
              </div>
            </article>
          </section>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
