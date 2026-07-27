<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { courseApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import CourseCover from '../components/course/CourseCover.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppSheet from '../components/primitives/AppSheet.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import CourseCard from '../components/course/CourseCard.vue'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'

const auth = useAuthStore()
const courseStore = useCourseStore()
const loading = ref(true)
const saving = ref(false)
const createOpen = ref(false)
const loadError = ref('')
const createError = ref('')
const name = ref('')
const code = ref('')
const description = ref('')

const totals = computed(() => courseStore.courses.reduce(
  (result, course) => ({
    resources: result.resources + course.resource_count,
    nodes: result.nodes + course.node_count,
    relations: result.relations + course.relation_count,
  }),
  { resources: 0, nodes: 0, relations: 0 },
))
const stats = computed(() => [
  { icon: 'book', label: '全部课程', value: courseStore.courses.length, tone: 'blue' },
  { icon: 'file', label: '课程资源', value: totals.value.resources, tone: 'purple' },
  { icon: 'check', label: '知识点', value: totals.value.nodes, tone: 'green' },
  { icon: 'relation', label: '知识关系', value: totals.value.relations, tone: 'blue' },
])
const remainingCourses = computed(() => courseStore.coursesByKnowledgeSize.filter(
  (course) => course.id !== courseStore.featuredCourse?.id,
))

async function load() {
  loading.value = true
  loadError.value = ''
  try { await courseStore.loadCourses() } catch (err) { loadError.value = errorText(err) } finally { loading.value = false }
}

async function createCourse() {
  saving.value = true
  createError.value = ''
  try {
    await courseApi.create({
      name: name.value.trim(),
      code: code.value.trim(),
      description: description.value.trim(),
    })
    name.value = ''
    code.value = ''
    description.value = ''
    await load()
    createOpen.value = false
  } catch (err) { createError.value = errorText(err) } finally { saving.value = false }
}

function openCreateSheet() {
  createError.value = ''
  createOpen.value = true
}

function closeCreateSheet() {
  if (!saving.value) createOpen.value = false
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="course-management-page">
        <header class="course-management-hero">
          <div class="course-management-heading">
            <span class="dashboard-eyebrow"><AppIcon
              name="bookMarked"
              :size="15"
            /> 课程空间</span>
            <h1>课程管理</h1>
            <p>集中管理课程内容、知识建设进度与学习资源。</p>
          </div>
          <AppButton
            v-if="auth.isAdmin"
            icon="add"
            size="lg"
            @click="openCreateSheet"
          >
            创建课程
          </AppButton>
        </header>

        <ErrorState
          v-if="loadError"
          class="mb-5"
          :message="loadError"
        />
        <LoadingState
          v-if="loading"
          label="加载课程"
        />
        <EmptyState
          v-else-if="!courseStore.courses.length"
          title="暂无课程"
          description="创建第一门课程后开始构建知识图谱。"
        />
        <div
          v-else
          class="course-management-stack"
        >
          <section
            class="dashboard-stat-grid"
            aria-label="课程概览"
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

          <section
            v-if="courseStore.featuredCourse"
            class="course-feature-section"
          >
            <div class="course-section-heading">
              <div><span class="panel-kicker">重点</span><h2>主课程</h2></div>
              <span>按知识图谱规模排序</span>
            </div>
            <AppCardLink
              class="course-feature-link"
              :to="`/courses/${courseStore.featuredCourse.id}`"
              :label="`打开课程${courseStore.featuredCourse.name}`"
            >
              <article class="course-feature-card">
                <CourseCover
                  class="course-feature-cover"
                  :src="courseStore.featuredCourse.cover_url"
                />
                <span class="course-feature-copy">
                  <small>{{ courseStore.featuredCourse.code || '重点课程' }}</small>
                  <strong>{{ courseStore.featuredCourse.name }}</strong>
                  <p>{{ courseStore.featuredCourse.description || '暂无课程描述' }}</p>
                  <span class="course-feature-stats">
                    <span><strong>{{ courseStore.featuredCourse.resource_count }}</strong><small>资源</small></span>
                    <span><strong>{{ courseStore.featuredCourse.node_count }}</strong><small>节点</small></span>
                    <span><strong>{{ courseStore.featuredCourse.relation_count }}</strong><small>关系</small></span>
                  </span>
                </span>
                <span class="course-feature-open"><AppIcon name="next" /></span>
              </article>
            </AppCardLink>
          </section>

          <section
            v-if="remainingCourses.length"
            class="course-library-section"
          >
            <div class="course-section-heading">
              <div><span class="panel-kicker">课程库</span><h2>其他课程</h2></div>
              <span>{{ remainingCourses.length }} 门课程</span>
            </div>
            <div class="course-library-grid">
              <CourseCard
                v-for="course in remainingCourses"
                :key="course.id"
                :course="course"
              />
            </div>
          </section>
        </div>
      </PageContainer>
    </MotionPage>

    <AppSheet
      :open="createOpen"
      title="创建课程"
      description="添加课程基础信息，后续可继续上传资源并构建图谱。"
      @close="closeCreateSheet"
    >
      <form
        class="course-create-form"
        @submit.prevent="createCourse"
      >
        <ErrorState
          v-if="createError"
          :message="createError"
        />
        <label>
          <span>课程名称</span>
          <input
            v-model="name"
            class="field"
            placeholder="例如：人工智能基础"
            required
          >
        </label>
        <label>
          <span>课程代码</span>
          <input
            v-model="code"
            class="field"
            placeholder="例如：AI-101"
          >
        </label>
        <label>
          <span>课程描述</span>
          <textarea
            v-model="description"
            class="field course-description-field"
            placeholder="简要说明课程目标与主要内容"
          />
        </label>
        <div class="course-create-actions">
          <AppButton
            type="button"
            variant="secondary"
            :disabled="saving"
            @click="closeCreateSheet"
          >
            取消
          </AppButton>
          <AppButton
            type="submit"
            icon="add"
            :loading="saving"
          >
            创建课程
          </AppButton>
        </div>
      </form>
    </AppSheet>
  </AppLayout>
</template>
