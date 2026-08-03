<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { extractionApi, resourceApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import ExtractionTaskList from '../components/course/ExtractionTaskList.vue'
import ResourceList from '../components/course/ResourceList.vue'
import CourseWorkflowNav from '../components/course/CourseWorkflowNav.vue'
import CourseCover from '../components/course/CourseCover.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppFilePicker from '../components/primitives/AppFilePicker.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { ExtractionTask, Resource } from '../types'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const courseStore = useCourseStore()
const courseId = computed(() => Number(route.params.courseId))
const activeSection = computed(() => route.hash === '#extraction' ? 'extraction' : 'resources')
const resources = ref<Resource[]>([])
const tasks = ref<ExtractionTask[]>([])
const loading = ref(true)
const uploading = ref(false)
const extractingId = ref<number | null>(null)
const loadError = ref('')
const operationError = ref('')
const timers = new Map<number, number>()

const resourceSummary = computed(() => ({
  total: resources.value.length,
  ready: resources.value.filter((resource) => ['parsed', 'completed'].includes(resource.parse_status)).length,
  size: formatTotalSize(resources.value.reduce((sum, resource) => sum + resource.file_size, 0)),
}))
const taskSummary = computed(() => ({
  total: tasks.value.length,
  running: tasks.value.filter((task) => task.status === 'running' || task.status === 'pending').length,
  completed: tasks.value.filter((task) => task.status === 'completed').length,
}))

function formatTotalSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

async function load() {
  timers.forEach((timer) => window.clearInterval(timer))
  timers.clear()
  loading.value = true
  loadError.value = ''
  operationError.value = ''
  try {
    await courseStore.loadCourse(courseId.value)
    const [resourcePage, taskPage] = await Promise.all([
      resourceApi.list(courseId.value),
      extractionApi.list(courseId.value),
    ])
    resources.value = resourcePage.items
    tasks.value = taskPage.items
    tasks.value
      .filter((task) => task.status === 'running' || task.status === 'pending')
      .forEach((task) => pollTask(task.id))
  } catch (err) {
    loadError.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function upload(file: File) {
  uploading.value = true
  operationError.value = ''
  try {
    await resourceApi.upload(courseId.value, file)
    await load()
  } catch (err) {
    operationError.value = errorText(err)
  } finally {
    uploading.value = false
  }
}

async function extract(resource: Resource) {
  extractingId.value = resource.id
  operationError.value = ''
  try {
    const task = await extractionApi.start(resource.id)
    tasks.value = [task, ...tasks.value]
    pollTask(task.id)
  } catch (err) {
    operationError.value = errorText(err)
  } finally {
    extractingId.value = null
  }
}

function pollTask(taskId: number) {
  if (timers.has(taskId)) return
  const timer = window.setInterval(async () => {
    try {
      const task = await extractionApi.task(taskId)
      tasks.value = tasks.value.map((item) => (item.id === task.id ? task : item))
      if (task.status === 'completed' || task.status === 'failed') {
        window.clearInterval(timer)
        timers.delete(taskId)
        if (task.status === 'completed') router.push(`/courses/${courseId.value}/review/${task.id}`)
      }
    } catch (err) {
      window.clearInterval(timer)
      timers.delete(taskId)
      operationError.value = errorText(err)
    }
  }, 1800)
  timers.set(taskId, timer)
}

watch(() => route.params.courseId, load)
onMounted(load)
onUnmounted(() => {
  timers.forEach((timer) => window.clearInterval(timer))
  timers.clear()
})
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="course-detail-page">
        <header class="course-detail-hero">
          <div class="course-detail-heading">
            <CourseCover
              v-if="courseStore.currentCourse"
              class="course-detail-cover"
              :course="courseStore.currentCourse"
            />
            <div class="course-detail-copy">
              <span class="dashboard-eyebrow">
                <AppIcon
                  :name="activeSection === 'resources' ? 'resource' : 'extraction'"
                  :size="15"
                />
                {{ activeSection === 'resources' ? '课程资源' : '知识抽取' }}
              </span>
              <h1>{{ courseStore.currentCourse?.name || '课程详情' }}</h1>
              <p>{{ activeSection === 'resources' ? '集中管理课程文档、课件与媒体，为知识抽取准备可靠来源。' : '跟踪资源抽取进度，检查候选知识点与关系。' }}</p>
            </div>
          </div>
          <div class="course-detail-actions">
            <AppFilePicker
              v-if="activeSection === 'resources' && auth.isAdmin"
              accept=".txt,.docx,.pdf"
              :loading="uploading"
              @select="upload"
            />
          </div>
        </header>

        <CourseWorkflowNav
          :course-id="courseId"
          :active="activeSection"
          :resource-count="resources.length"
          :node-count="courseStore.currentCourse?.node_count || 0"
        />

        <ErrorState
          v-if="loadError"
          class="mb-4"
          :message="loadError"
        />
        <LoadingState
          v-if="loading"
          label="加载课程详情"
        />

        <template v-else>
          <section
            v-if="activeSection === 'resources'"
            id="resources"
            class="resource-workspace course-anchor-section"
          >
            <header class="resource-workspace-header">
              <div>
                <span class="panel-kicker">资源库</span>
                <h2>课程资料</h2>
                <p>支持 TXT、DOCX 与 PDF，解析完成后可发起智能抽取。</p>
              </div>
              <div
                class="resource-summary"
                aria-label="资源概览"
              >
                <span><strong>{{ resourceSummary.total }}</strong><small>全部资源</small></span>
                <span><strong>{{ resourceSummary.ready }}</strong><small>可抽取</small></span>
                <span><strong>{{ resourceSummary.size }}</strong><small>总容量</small></span>
              </div>
            </header>
            <ErrorState
              v-if="operationError"
              class="resource-operation-error"
              :message="operationError"
            />
            <EmptyState
              v-if="!resources.length"
              title="暂无资源"
              description="上传课程资料后，可继续解析并抽取知识。"
            />
            <ResourceList
              v-else
              :resources="resources"
              :extracting-id="extractingId"
              @extract="extract"
            />
          </section>

          <section
            v-else
            id="extraction"
            class="extraction-workspace course-anchor-section"
          >
            <header class="resource-workspace-header">
              <div><span class="panel-kicker">任务中心</span><h2>抽取任务</h2><p>查看处理状态，并进入 Review 确认知识点和关系。</p></div>
              <div
                class="resource-summary"
                aria-label="任务概览"
              >
                <span><strong>{{ taskSummary.total }}</strong><small>全部任务</small></span>
                <span><strong>{{ taskSummary.running }}</strong><small>处理中</small></span>
                <span><strong>{{ taskSummary.completed }}</strong><small>已完成</small></span>
              </div>
            </header>
            <ErrorState
              v-if="operationError"
              class="resource-operation-error"
              :message="operationError"
            />
            <EmptyState
              v-if="!tasks.length"
              title="暂无抽取任务"
              description="从课程资源发起智能抽取后，任务会显示在这里。"
            />
            <ExtractionTaskList
              v-else
              :tasks="tasks"
            />
          </section>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
