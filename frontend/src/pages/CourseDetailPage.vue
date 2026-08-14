<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseApi, extractionApi, resourceApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import ExtractionTaskList from '../components/course/ExtractionTaskList.vue'
import ResourceList from '../components/course/ResourceList.vue'
import CourseWorkflowNav from '../components/course/CourseWorkflowNav.vue'
import CourseCover from '../components/course/CourseCover.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import PageHeader from '../components/app/PageHeader.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppFilePicker from '../components/primitives/AppFilePicker.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { vSmoothCorner } from '../directives/smoothCorner'
import InlineMetrics from '../components/app/InlineMetrics.vue'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import { openUrlInNewTab } from '../lib/open-url'
import { uiConfig } from '../design/tokens'
import { isExtractableResource, resourceUploadAccept } from '../domain/resourceModel'
import type { Course, ExtractionTask, Resource } from '../types'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const courseStore = useCourseStore()
const courseId = computed(() => Number(route.params.courseId))
const pageCourse = ref<Course | null>(null)
const activeSection = computed(() => (
  route.path.endsWith('/extraction') ? 'extraction' : 'resources'
))
const resources = ref<Resource[]>([])
const tasks = ref<ExtractionTask[]>([])
const loading = ref(true)
const uploading = ref(false)
const openingResourceId = ref<number | null>(null)
const extractingId = ref<number | null>(null)
const retryingTaskId = ref<number | null>(null)
const loadError = ref('')
const operationError = ref('')
const uploadError = ref('')
const selectedFile = ref<File | null>(null)
const timers = new Map<number, number>()
const pollControllers = new Map<number, AbortController>()
const resourcePage = ref(1)
const resourceTotal = ref(0)
const resourcePageSize = ref(0)
const resourceLoading = ref(false)
const resourcePageError = ref('')
const resourcePageErrorPage = ref<number | null>(null)
const taskPage = ref(1)
const taskTotal = ref(0)
const taskPageSize = ref(0)
const taskLoading = ref(false)
const taskPageError = ref('')
const taskPageErrorPage = ref<number | null>(null)
let resourceRequestVersion = 0
let taskRequestVersion = 0
let resourceRequestController: AbortController | null = null
let taskRequestController: AbortController | null = null
let pollGeneration = 0
let componentMounted = false
let operationSequence = 0
let activeExtractOperationId = 0
let activeRetryOperationId = 0

const resourceSummary = computed(() => ({
  total: resources.value.length,
  ready: resources.value.filter(isExtractableResource).length,
  size: formatTotalSize(resources.value.reduce((sum, resource) => sum + resource.file_size, 0)),
}))
const taskSummary = computed(() => ({
  total: tasks.value.length,
  running: tasks.value.filter((task) => task.status === 'running' || task.status === 'pending').length,
  completed: tasks.value.filter((task) => task.status === 'completed').length,
}))
const resourcePageCount = computed(() => pageCount(resourceTotal.value, resourcePageSize.value))
const taskPageCount = computed(() => pageCount(taskTotal.value, taskPageSize.value))

function pageCount(total: number, pageSize: number) {
  return pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1
}

function formatTotalSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

async function openResource(resource: Resource) {
  openingResourceId.value = resource.id
  operationError.value = ''
  try {
    const result = await resourceApi.open(resource)
    if (result.kind === 'external') {
      openUrlInNewTab(result.url)
      return
    }
    const objectUrl = URL.createObjectURL(result.blob)
    openUrlInNewTab(objectUrl)
  } catch (err) {
    operationError.value = errorText(err)
  } finally {
    openingResourceId.value = null
  }
}

function isCurrentGeneration(generation: number, requestedCourseId: number) {
  return componentMounted && generation === pollGeneration && requestedCourseId === courseId.value
}

async function loadResourcePage(
  requestedPage: number,
  requestedCourseId = courseId.value,
  generation = pollGeneration,
) {
  const version = ++resourceRequestVersion
  resourceRequestController?.abort()
  const controller = new AbortController()
  resourceRequestController = controller
  resourceLoading.value = true
  resourcePageError.value = ''
  resourcePageErrorPage.value = null
  const options = {
    page: requestedPage,
    ...(resourcePageSize.value > 0 ? { pageSize: resourcePageSize.value } : {}),
    signal: controller.signal,
  }
  try {
    const response = await resourceApi.list(requestedCourseId, options)
    if (!isCurrentGeneration(generation, requestedCourseId) || version !== resourceRequestVersion || controller.signal.aborted) return
    resources.value = response.items
    resourcePage.value = response.page
    resourceTotal.value = response.total
    resourcePageSize.value = response.page_size
  } catch (err) {
    if (isCurrentGeneration(generation, requestedCourseId) && version === resourceRequestVersion && !controller.signal.aborted) {
      resourcePageError.value = errorText(err)
      resourcePageErrorPage.value = requestedPage
    }
    return null
  } finally {
    if (resourceRequestController === controller) {
      resourceRequestController = null
      if (version === resourceRequestVersion) resourceLoading.value = false
    }
  }
}

async function loadTaskPage(
  requestedPage: number,
  requestedCourseId = courseId.value,
  generation = pollGeneration,
) {
  const version = ++taskRequestVersion
  taskRequestController?.abort()
  clearTaskPollers()
  const controller = new AbortController()
  taskRequestController = controller
  taskLoading.value = true
  taskPageError.value = ''
  taskPageErrorPage.value = null
  const options = {
    page: requestedPage,
    ...(taskPageSize.value > 0 ? { pageSize: taskPageSize.value } : {}),
    signal: controller.signal,
  }
  try {
    const response = await extractionApi.list(requestedCourseId, options)
    if (!isCurrentGeneration(generation, requestedCourseId) || version !== taskRequestVersion || controller.signal.aborted) return
    tasks.value = response.items
    taskPage.value = response.page
    taskTotal.value = response.total
    taskPageSize.value = response.page_size
    tasks.value
      .filter((task) => task.status === 'running' || task.status === 'pending')
      .forEach((task) => pollTask(task.id, requestedCourseId, generation))
  } catch (err) {
    if (isCurrentGeneration(generation, requestedCourseId) && version === taskRequestVersion && !controller.signal.aborted) {
      taskPageError.value = errorText(err)
      taskPageErrorPage.value = requestedPage
    }
    return null
  } finally {
    if (taskRequestController === controller) {
      taskRequestController = null
      if (version === taskRequestVersion) taskLoading.value = false
    }
  }
}

async function load() {
  const requestedCourseId = Number(route.params.courseId)
  clearPollers()
  const generation = pollGeneration
  resourcePage.value = 1
  resourceTotal.value = 0
  resourcePageSize.value = 0
  resourcePageError.value = ''
  resourcePageErrorPage.value = null
  taskPage.value = 1
  taskTotal.value = 0
  taskPageSize.value = 0
  taskPageError.value = ''
  taskPageErrorPage.value = null
  resources.value = []
  tasks.value = []
  pageCourse.value = null
  loading.value = true
  loadError.value = ''
  operationError.value = ''
  try {
    const course = await courseApi.detail(requestedCourseId)
    if (!isCurrentGeneration(generation, requestedCourseId)) return
    pageCourse.value = course
    courseStore.currentCourse = course
    await Promise.all([
      loadResourcePage(1, requestedCourseId, generation),
      loadTaskPage(1, requestedCourseId, generation),
    ])
  } catch (err) {
    if (isCurrentGeneration(generation, requestedCourseId)) loadError.value = errorText(err)
  } finally {
    if (isCurrentGeneration(generation, requestedCourseId)) loading.value = false
  }
}

function changeResourcePage(page: number) {
  if (page < 1 || page > resourcePageCount.value || page === resourcePage.value) return
  void loadResourcePage(page)
}

function changeTaskPage(page: number) {
  if (page < 1 || page > taskPageCount.value || page === taskPage.value) return
  void loadTaskPage(page)
}

function retryResourcePage() {
  void loadResourcePage(resourcePageErrorPage.value ?? resourcePage.value)
}

function retryTaskPage() {
  void loadTaskPage(taskPageErrorPage.value ?? taskPage.value)
}

async function upload(file: File) {
  selectedFile.value = file
  uploading.value = true
  uploadError.value = ''
  try {
    await resourceApi.upload(courseId.value, file)
    selectedFile.value = null
    await load()
  } catch (err) {
    uploadError.value = errorText(err)
  } finally {
    uploading.value = false
  }
}

async function extract(resource: Resource) {
  if (extractingId.value !== null || tasks.value.some((task) => task.resource_id === resource.id && ['running', 'pending'].includes(task.status))) {
    operationError.value = '该资源已有抽取任务正在处理，请等待当前任务完成。'
    return
  }
  const requestedCourseId = courseId.value
  const generation = pollGeneration
  const operationId = ++operationSequence
  activeExtractOperationId = operationId
  extractingId.value = resource.id
  operationError.value = ''
  try {
    await extractionApi.start(resource.id)
    if (!isCurrentOperation(requestedCourseId, generation, operationId, 'extract')) return
    await loadTaskPage(1, requestedCourseId, generation)
    if (!isCurrentOperation(requestedCourseId, generation, operationId, 'extract')) return
  } catch (err) {
    if (isCurrentOperation(requestedCourseId, generation, operationId, 'extract')) operationError.value = errorText(err)
  } finally {
    if (activeExtractOperationId === operationId && isCurrentGeneration(generation, requestedCourseId)) {
      activeExtractOperationId = 0
      extractingId.value = null
    }
  }
}

async function retry(task: ExtractionTask) {
  if (retryingTaskId.value !== null || tasks.value.some((item) => item.resource_id === task.resource_id && ['running', 'pending'].includes(item.status))) {
    operationError.value = '该资源已有抽取任务正在处理，请勿重复发起。'
    return
  }
  const requestedCourseId = courseId.value
  const generation = pollGeneration
  const operationId = ++operationSequence
  activeRetryOperationId = operationId
  retryingTaskId.value = task.id
  operationError.value = ''
  try {
    await extractionApi.start(task.resource_id)
    if (!isCurrentOperation(requestedCourseId, generation, operationId, 'retry')) return
    await loadTaskPage(1, requestedCourseId, generation)
    if (!isCurrentOperation(requestedCourseId, generation, operationId, 'retry')) return
  } catch (err) {
    if (isCurrentOperation(requestedCourseId, generation, operationId, 'retry')) operationError.value = errorText(err)
  } finally {
    if (activeRetryOperationId === operationId && isCurrentGeneration(generation, requestedCourseId)) {
      activeRetryOperationId = 0
      retryingTaskId.value = null
    }
  }
}

function isCurrentOperation(
  requestedCourseId: number,
  generation: number,
  operationId: number,
  kind: 'extract' | 'retry',
) {
  return isCurrentGeneration(generation, requestedCourseId)
    && (kind === 'extract' ? activeExtractOperationId : activeRetryOperationId) === operationId
}

function clearTaskPollers() {
  timers.forEach((timer) => window.clearTimeout(timer))
  timers.clear()
  pollControllers.forEach((controller) => controller.abort())
  pollControllers.clear()
}

function clearPollers() {
  pollGeneration += 1
  resourceRequestVersion += 1
  taskRequestVersion += 1
  resourceRequestController?.abort()
  taskRequestController?.abort()
  resourceRequestController = null
  taskRequestController = null
  clearTaskPollers()
  resourceLoading.value = false
  taskLoading.value = false
  activeExtractOperationId = 0
  activeRetryOperationId = 0
  extractingId.value = null
  retryingTaskId.value = null
}

function pollTask(taskId: number, requestedCourseId: number, generation = pollGeneration) {
  if (!isCurrentGeneration(generation, requestedCourseId)) return
  if (timers.has(taskId) || pollControllers.has(taskId)) return
  const timer = window.setTimeout(async () => {
    timers.delete(taskId)
    if (!isCurrentGeneration(generation, requestedCourseId) || pollControllers.has(taskId)) return
    const controller = new AbortController()
    pollControllers.set(taskId, controller)
    let shouldContinue = true
    try {
      const task = await extractionApi.task(taskId, { signal: controller.signal })
      if (!isCurrentGeneration(generation, requestedCourseId) || controller.signal.aborted) return
      tasks.value = tasks.value.map((item) => (item.id === task.id ? task : item))
      if (task.status === 'completed' || task.status === 'failed') {
        shouldContinue = false
        if (task.status === 'completed') void router.push(`/courses/${requestedCourseId}/review/${task.id}`)
      }
    } catch (err) {
      shouldContinue = false
      if (isCurrentGeneration(generation, requestedCourseId) && !controller.signal.aborted) operationError.value = errorText(err)
    } finally {
      if (pollControllers.get(taskId) === controller) pollControllers.delete(taskId)
      if (componentMounted && shouldContinue && isCurrentGeneration(generation, requestedCourseId) && !controller.signal.aborted) {
        pollTask(taskId, requestedCourseId, generation)
      }
    }
  }, uiConfig.extractionPollMs)
  timers.set(taskId, timer)
}

watch(() => route.params.courseId, load)
onMounted(() => {
  componentMounted = true
  void load()
})
onUnmounted(() => {
  componentMounted = false
  clearPollers()
})
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer
        class="course-detail-page"
        :data-section="activeSection"
      >
        <PageHeader
          :eyebrow="activeSection === 'resources' ? '课程资源' : '知识抽取'"
          :title="pageCourse?.name || '课程详情'"
          :description="activeSection === 'resources' ? '集中管理课程文档、课件与媒体，为知识抽取准备可靠来源。' : '跟踪资源抽取进度，检查候选知识点与关系。'"
        >
          <template #leading>
            <CourseCover
              v-if="pageCourse"
              class="course-detail-cover"
              :course="pageCourse"
            />
          </template>
          <template #actions>
            <AppFilePicker
              v-if="auth.isAdmin && pageCourse"
              :accept="resourceUploadAccept"
              label="上传资源"
              :selected-file-name="selectedFile?.name"
              :error="uploadError"
              :loading="uploading"
              @select="upload"
            />
          </template>
        </PageHeader>

        <section
          v-if="pageCourse"
          v-smooth-corner
          class="course-context-deck"
        >
          <CourseWorkflowNav
            :course-id="courseId"
            :active="activeSection"
            :resource-count="resourceTotal"
            :node-count="pageCourse.node_count"
          />
          <InlineMetrics
            :items="[
              { icon: 'resource', label: '资源', value: pageCourse.resource_count },
              { icon: 'relation', label: '知识点', value: pageCourse.node_count },
              { icon: 'link', label: '关系', value: pageCourse.relation_count },
              { icon: 'check', label: '可抽取', value: resourceSummary.ready },
              { icon: 'extraction', label: '抽取任务', value: taskSummary.total },
            ]"
            label="课程统计"
          />
        </section>

        <ErrorState
          v-if="loadError"
          class="mb-4"
          :message="loadError"
          show-retry
          @retry="load"
        >
          <template #actions>
            <AppButton
              variant="secondary"
              size="sm"
              @click="router.push('/courses')"
            >
              返回课程管理
            </AppButton>
          </template>
        </ErrorState>
        <LoadingState
          v-if="loading"
          label="加载课程详情"
        />

        <template v-else-if="!loadError">
          <div class="course-detail-workspace-grid">
            <section
              v-smooth-corner
              class="resource-workspace"
            >
              <header class="resource-workspace-header">
                <div>
                  <h2>课程资料</h2>
                  <p>可上传并解析 TXT、DOCX、PDF；网页、PPTX、视频作为参考资源打开，不参与当前智能抽取。</p>
                </div>
                <div
                  class="resource-summary"
                  aria-label="资源概览"
                >
                  <span><strong>{{ resourceSummary.total }}</strong><small>本页资源</small></span>
                  <span><strong>{{ resourceSummary.ready }}</strong><small>本页可抽取</small></span>
                  <span><strong>{{ resourceSummary.size }}</strong><small>本页容量</small></span>
                </div>
              </header>
              <ErrorState
                v-if="uploadError"
                class="resource-operation-error"
                :message="uploadError"
                show-retry
                @retry="selectedFile && upload(selectedFile)"
              />
              <ErrorState
                v-if="resourcePageError"
                class="resource-operation-error"
                :message="resourcePageError"
                show-retry
                @retry="retryResourcePage"
              />
              <EmptyState
                v-if="!resources.length && !resourcePageError"
                title="暂无资源"
                description="上传课程资料后，可继续解析并抽取知识。"
              />
              <ResourceList
                v-else-if="resources.length"
                :resources="resources"
                :extracting-id="extractingId"
                :opening-id="openingResourceId"
                @extract="extract"
                @open="openResource"
              />
              <nav
                v-if="resourcePageCount > 1"
                class="course-detail-pagination"
                aria-label="资源分页"
              >
                <span>第 {{ resourcePage }} / {{ resourcePageCount }} 页，共 {{ resourceTotal }} 条</span>
                <div>
                  <AppButton
                    size="sm"
                    variant="secondary"
                    icon="back"
                    label="资源上一页"
                    :disabled="resourceLoading || resourcePage <= 1"
                    @click="changeResourcePage(resourcePage - 1)"
                  >
                    上一页
                  </AppButton>
                  <AppButton
                    size="sm"
                    variant="secondary"
                    icon="next"
                    label="资源下一页"
                    :disabled="resourceLoading || resourcePage >= resourcePageCount"
                    @click="changeResourcePage(resourcePage + 1)"
                  >
                    下一页
                  </AppButton>
                </div>
              </nav>
            </section>

            <section
              v-smooth-corner
              class="extraction-workspace"
            >
              <header class="resource-workspace-header">
                <div><h2>抽取任务</h2><p>查看处理状态，并进入 Review 确认知识点和关系。</p></div>
                <div
                  class="resource-summary"
                  aria-label="任务概览"
                >
                  <span><strong>{{ taskSummary.total }}</strong><small>本页任务</small></span>
                  <span><strong>{{ taskSummary.running }}</strong><small>本页处理中</small></span>
                  <span><strong>{{ taskSummary.completed }}</strong><small>本页已完成</small></span>
                </div>
              </header>
              <ErrorState
                v-if="operationError"
                class="resource-operation-error"
                :message="operationError"
              />
              <ErrorState
                v-if="taskPageError"
                class="resource-operation-error"
                :message="taskPageError"
                show-retry
                @retry="retryTaskPage"
              />
              <EmptyState
                v-if="!tasks.length && !taskPageError"
                title="暂无抽取任务"
                description="从课程资源发起智能抽取后，任务会显示在这里。"
              />
              <ExtractionTaskList
                v-else-if="tasks.length"
                :tasks="tasks"
                :retrying-id="retryingTaskId"
                @retry="retry"
              />
              <nav
                v-if="taskPageCount > 1"
                class="course-detail-pagination"
                aria-label="抽取任务分页"
              >
                <span>第 {{ taskPage }} / {{ taskPageCount }} 页，共 {{ taskTotal }} 条</span>
                <div>
                  <AppButton
                    size="sm"
                    variant="secondary"
                    icon="back"
                    label="任务上一页"
                    :disabled="taskLoading || taskPage <= 1"
                    @click="changeTaskPage(taskPage - 1)"
                  >
                    上一页
                  </AppButton>
                  <AppButton
                    size="sm"
                    variant="secondary"
                    icon="next"
                    label="任务下一页"
                    :disabled="taskLoading || taskPage >= taskPageCount"
                    @click="changeTaskPage(taskPage + 1)"
                  >
                    下一页
                  </AppButton>
                </div>
              </nav>
            </section>
          </div>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
