<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import FirstUseGuide from '../components/onboarding/FirstUseGuide.vue'
import CourseCover from '../components/course/CourseCover.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppTextLink from '../components/primitives/AppTextLink.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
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
  { icon: 'book', label: '我的课程', value: courseStore.courses.length, tone: 'blue' },
  { icon: 'check', label: '知识点', value: totalNodes.value, tone: 'green' },
  { icon: 'relation', label: '知识关系', value: totalRelations.value, tone: 'blue' },
  { icon: 'file', label: '学习资源', value: totalResources.value, tone: 'purple' },
])
const featuredCourses = computed(() => courseStore.coursesByKnowledgeSize.slice(0, 2))

async function load() {
  loading.value = true
  error.value = ''
  try {
    await courseStore.loadCourses()
    const first = courseStore.featuredCourse
    if (first) featuredNodes.value = (await graphApi.graph(first.id)).nodes.slice(0, 4)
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
            <span class="dashboard-eyebrow"><AppIcon
              name="sparkles"
              :size="15"
            /> 学习工作台</span>
            <h1>欢迎回来，{{ auth.user?.username || '同学' }}</h1>
            <p>查看课程建设进度，继续完善课程知识图谱。</p>
          </div>
          <AppCardLink
            v-if="featuredCourses[0]"
            class="dashboard-resume-card"
            :to="`/courses/${featuredCourses[0].id}`"
            :label="`打开课程${featuredCourses[0].name}`"
          >
            <span class="dashboard-resume-icon"><AppIcon
              name="play"
              :size="19"
            /></span>
            <span>
              <small>进入课程</small>
              <strong>{{ featuredCourses[0].name }}</strong>
            </span>
            <AppIcon
              name="next"
              :size="17"
            />
          </AppCardLink>
        </header>

        <ErrorState
          v-if="error"
          class="mb-5"
          :message="error"
        />
        <LoadingState
          v-if="loading"
          label="加载首页数据"
        />

        <div
          v-else
          class="dashboard-stack"
        >
          <FirstUseGuide
            v-if="!courseStore.courses.length"
            :admin="auth.isAdmin"
          />
          <template v-else>
            <section
              class="dashboard-stat-grid"
              aria-label="学习概览"
            >
              <article
                v-for="item in stats"
                :key="item.label"
                class="dashboard-stat-card"
              >
                <span
                  class="dashboard-stat-icon"
                  :data-tone="item.tone"
                ><AppIcon
                  :name="item.icon"
                  :size="27"
                /></span>
                <span><strong>{{ item.value }}</strong><small>{{ item.label }}</small></span>
              </article>
            </section>

            <section class="dashboard-workspace-grid">
              <article class="dashboard-panel dashboard-courses-panel">
                <div class="panel-heading">
                  <div><span class="panel-kicker">重点</span><h2>我的课程</h2></div>
                  <AppTextLink
                    to="/courses"
                    label="查看全部课程"
                  >
                    查看全部
                  </AppTextLink>
                </div>
                <EmptyState
                  v-if="!featuredCourses.length"
                  title="暂无课程"
                  description="课程创建后会显示在这里。"
                />
                <div
                  v-else
                  class="dashboard-course-list"
                >
                  <AppCardLink
                    v-for="course in featuredCourses"
                    :key="course.id"
                    class="dashboard-course-link"
                    :to="`/courses/${course.id}`"
                    :label="`打开课程${course.name}`"
                  >
                    <article class="dashboard-course-row">
                      <CourseCover
                        class="dashboard-course-cover"
                        :src="course.cover_url"
                      />
                      <span class="dashboard-course-copy">
                        <span class="dashboard-course-title">
                          <strong>{{ course.name }}</strong>
                        </span>
                        <small>{{ course.code || course.description || '课程知识图谱' }}</small>
                        <span class="course-metrics-copy">
                          <span>知识规模</span>
                          <strong>{{ course.node_count }} 点 · {{ course.relation_count }} 关系</strong>
                        </span>
                      </span>
                      <span class="dashboard-course-open"><AppIcon
                        name="next"
                        :size="16"
                      /></span>
                    </article>
                  </AppCardLink>
                </div>
              </article>

              <article class="dashboard-panel dashboard-recent-panel">
                <div class="panel-heading">
                  <div><span class="panel-kicker">图谱</span><h2>知识预览</h2></div>
                </div>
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
              </article>
            </section>
          </template>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
