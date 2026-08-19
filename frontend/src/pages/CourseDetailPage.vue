<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseApi, extractionApi, resourceApi } from '../api'
import { errorText } from '../api/client'
import ExtractionTaskList from '../components/course/ExtractionTaskList.vue'
import ResourceList from '../components/course/ResourceList.vue'
import CourseWorkflowNav from '../components/course/CourseWorkflowNav.vue'
import CourseCover from '../components/course/CourseCover.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import PageHeader from '../components/app/PageHeader.vue'
import AppFilePicker from '../components/primitives/AppFilePicker.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { Button } from '../components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../directives/smoothCorner'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import { openUrlInNewTab } from '../lib/open-url'
import { uiConfig } from '../design/tokens'
import { isExtractableResource, resourceUploadAccept } from '../domain/resourceModel'
import { withMinDelay } from '../lib/utils'
import type { Course, ExtractionTask, Resource } from '../types'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const courseStore = useCourseStore()
const courseId = computed(() => Number(route.params.courseId))
const pageCourse = ref<Course | null>(
  courseStore.courses.find((c) => c.id === Number(route.params.courseId)) || null
)
const activeSection = computed(() => (
  route.path.endsWith('/extraction') ? 'extraction' : 'resources'
))
const resources = ref<Resource[]>([])
const tasks = ref<ExtractionTask[]>([])
const loading = ref(!pageCourse.value)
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
  if (pageCourse.value?.id !== requestedCourseId) {
    pageCourse.value = courseStore.courses.find((c) => c.id === requestedCourseId) || null
  }
  if (!pageCourse.value) {
    loading.value = true
  }
  loadError.value = ''
  operationError.value = ''
  try {
    const fetchPromise = courseApi.detail(requestedCourseId)
    const course = loading.value ? await withMinDelay(fetchPromise, 350) : await fetchPromise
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
  
    <MotionPage>
      <main
        class="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6"
        :data-section="activeSection"
      >
        <!-- Page Header -->
        <PageHeader
          :eyebrow="activeSection === 'resources' ? '课程资源' : '知识抽取'"
          :title="pageCourse?.name || '课程详情'"
          :description="activeSection === 'resources' ? '集中管理课程文档、课件与媒体，为知识抽取准备可靠来源。' : '跟踪资源抽取进度，检查候选知识点与关系。'"
        >
          <template #leading>
            <div class="size-12 shrink-0 overflow-hidden rounded-xl border border-border/80 bg-muted shadow-2xs">
              <CourseCover
                v-if="pageCourse"
                class="size-full object-cover"
                :course="pageCourse"
              />
            </div>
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

        <!-- Top Workflow Pipeline & Metrics Ribbon -->
        <section
          v-smooth-corner
          class="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between"
        >
          <CourseWorkflowNav
            v-if="pageCourse"
            class="flex-1"
            :course-id="courseId"
            :active="activeSection"
            :resource-count="resourceTotal"
            :node-count="pageCourse.node_count"
          />
          <div
            v-else
            class="flex-1 flex items-center gap-2"
          >
            <Skeleton class="h-8 w-28 rounded-lg" />
            <Skeleton class="h-8 w-28 rounded-lg" />
          </div>

          <!-- Inline Stats Strip -->
          <div
            v-if="pageCourse"
            class="flex items-center gap-4 px-2 py-1 text-xs text-muted-foreground border-t lg:border-t-0 lg:border-l border-border/60 lg:pl-5 shrink-0"
          >
            <span class="inline-flex items-center gap-1.5 font-medium">
              <span>资源</span>
              <strong class="font-mono text-foreground font-bold">{{ pageCourse.resource_count }}</strong>
            </span>
            <span class="text-border">·</span>
            <span class="inline-flex items-center gap-1.5 font-medium">
              <span>知识点</span>
              <strong class="font-mono text-foreground font-bold">{{ pageCourse.node_count }}</strong>
            </span>
            <span class="text-border">·</span>
            <span class="inline-flex items-center gap-1.5 font-medium">
              <span>关系</span>
              <strong class="font-mono text-foreground font-bold">{{ pageCourse.relation_count }}</strong>
            </span>
            <span class="text-border">·</span>
            <span class="inline-flex items-center gap-1.5 font-medium">
              <span>可抽取</span>
              <strong class="font-mono text-foreground font-bold">{{ resourceSummary.ready }}</strong>
            </span>
            <span class="text-border">·</span>
            <span class="inline-flex items-center gap-1.5 font-medium">
              <span>抽取任务</span>
              <strong class="font-mono text-foreground font-bold">{{ taskSummary.total }}</strong>
            </span>
          </div>
          <div
            v-else
            class="flex items-center gap-3 shrink-0"
          >
            <Skeleton class="h-4 w-48 rounded-md" />
          </div>
        </section>

        <!-- Error / Loading States -->
        <ErrorState
          v-if="loadError"
          class="mb-4"
          :message="loadError"
          show-retry
          @retry="load"
        >
          <template #actions>
            <Button
              variant="secondary"
              size="sm"
              class="rounded-xl shadow-2xs"
              @click="router.push('/courses')"
            >
              返回课程管理
            </Button>
          </template>
        </ErrorState>

        <!-- 2-Column Workspace Skeleton (matches Left Resources + Right Extraction) -->
        <div
          v-if="loading"
          class="w-full grid grid-cols-1 lg:grid-cols-2 gap-6 items-start"
          aria-label="加载课程详情"
          aria-live="polite"
          aria-busy="true"
        >
          <div class="flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4 min-h-[380px]">
            <div class="flex items-center justify-between border-b border-border/50 pb-3.5">
              <Skeleton class="h-5 w-28 rounded-lg" />
              <Skeleton class="h-6 w-16 rounded-md" />
            </div>
            <div class="space-y-2.5">
              <Skeleton
                v-for="i in 4"
                :key="i"
                class="h-14 w-full rounded-xl"
              />
            </div>
          </div>
          <div class="flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4 min-h-[380px]">
            <div class="flex items-center justify-between border-b border-border/50 pb-3.5">
              <Skeleton class="h-5 w-28 rounded-lg" />
              <Skeleton class="h-6 w-16 rounded-md" />
            </div>
            <div class="space-y-2.5">
              <Skeleton
                v-for="i in 4"
                :key="i"
                class="h-14 w-full rounded-xl"
              />
            </div>
          </div>
        </div>

        <!-- Two Column Main Workspace Grid -->
        <template v-else-if="!loadError">
          <div class="w-full grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <!-- Left Workspace: Course Resources -->
            <section
              v-smooth-corner
              class="flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4"
            >
              <!-- Section Header -->
              <header class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 pb-3.5">
                <div class="space-y-0.5">
                  <div class="flex items-center gap-2">
                    <h2 class="text-base font-bold tracking-tight text-foreground">
                      课程资料
                    </h2>
                    <span class="rounded-full bg-muted px-2 py-0.2 text-[11px] font-mono font-semibold text-muted-foreground">
                      {{ resourceSummary.total }}
                    </span>
                  </div>
                  <p class="text-xs text-muted-foreground leading-relaxed max-w-sm">
                    可上传并解析 TXT、DOCX、PDF；网页、PPTX、视频作为参考资源打开，不参与当前智能抽取。
                  </p>
                </div>

                <div
                  class="flex items-center gap-2 text-xs font-mono shrink-0"
                  aria-label="资源概览"
                >
                  <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-[11px] text-muted-foreground">
                    <span>本页资源:</span>
                    <strong class="text-foreground font-bold">{{ resourceSummary.total }}</strong>
                  </span>
                  <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-[11px] text-muted-foreground">
                    <span>可抽取:</span>
                    <strong class="text-foreground font-bold">{{ resourceSummary.ready }}</strong>
                  </span>
                  <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-[11px] text-muted-foreground">
                    <span>容量:</span>
                    <strong class="text-foreground font-bold">{{ resourceSummary.size }}</strong>
                  </span>
                </div>
              </header>

              <!-- Operation Errors -->
              <ErrorState
                v-if="uploadError"
                :message="uploadError"
                show-retry
                @retry="selectedFile && upload(selectedFile)"
              />
              <ErrorState
                v-if="resourcePageError"
                :message="resourcePageError"
                show-retry
                @retry="retryResourcePage"
              />

              <!-- Resource Empty State -->
              <EmptyState
                v-if="!resources.length && !resourcePageError"
                title="暂无资源"
                description="上传课程资料后，可继续解析并抽取知识。"
              />

              <!-- Resource List -->
              <ResourceList
                v-else-if="resources.length"
                :resources="resources"
                :extracting-id="extractingId"
                :opening-id="openingResourceId"
                @extract="extract"
                @open="openResource"
              />

              <!-- Resource Pagination -->
              <nav
                v-if="resourcePageCount > 1"
                class="flex items-center justify-between border-t border-border/50 pt-3 text-xs"
                aria-label="资源分页"
              >
                <span class="text-muted-foreground font-medium">第 {{ resourcePage }} / {{ resourcePageCount }} 页，共 {{ resourceTotal }} 条</span>
                <div class="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    class="rounded-lg h-7.5 text-xs shadow-2xs"
                    aria-label="资源上一页"
                    :disabled="resourceLoading || resourcePage <= 1"
                    @click="changeResourcePage(resourcePage - 1)"
                  >
                    上一页
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    class="rounded-lg h-7.5 text-xs shadow-2xs"
                    aria-label="资源下一页"
                    :disabled="resourceLoading || resourcePage >= resourcePageCount"
                    @click="changeResourcePage(resourcePage + 1)"
                  >
                    下一页
                  </Button>
                </div>
              </nav>
            </section>

            <!-- Right Workspace: Extraction Tasks -->
            <section
              v-smooth-corner
              class="flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4"
            >
              <!-- Section Header -->
              <header class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 pb-3.5">
                <div class="space-y-0.5">
                  <div class="flex items-center gap-2">
                    <h2 class="text-base font-bold tracking-tight text-foreground">
                      抽取任务
                    </h2>
                    <span class="rounded-full bg-muted px-2 py-0.2 text-[11px] font-mono font-semibold text-muted-foreground">
                      {{ taskSummary.total }}
                    </span>
                  </div>
                  <p class="text-xs text-muted-foreground leading-relaxed max-w-sm">
                    查看处理状态，并进入 Review 确认知识点和关系。
                  </p>
                </div>

                <div
                  class="flex items-center gap-2 text-xs font-mono shrink-0"
                  aria-label="任务概览"
                >
                  <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-[11px] text-muted-foreground">
                    <span>本页任务:</span>
                    <strong class="text-foreground font-bold">{{ taskSummary.total }}</strong>
                  </span>
                  <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-[11px] text-muted-foreground">
                    <span>处理中:</span>
                    <strong class="text-foreground font-bold">{{ taskSummary.running }}</strong>
                  </span>
                  <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-[11px] text-muted-foreground">
                    <span>已完成:</span>
                    <strong class="text-foreground font-bold">{{ taskSummary.completed }}</strong>
                  </span>
                </div>
              </header>

              <!-- Operation Errors -->
              <ErrorState
                v-if="operationError"
                :message="operationError"
              />
              <ErrorState
                v-if="taskPageError"
                :message="taskPageError"
                show-retry
                @retry="retryTaskPage"
              />

              <!-- Task Empty State -->
              <EmptyState
                v-if="!tasks.length && !taskPageError"
                title="暂无抽取任务"
                description="从课程资源发起智能抽取后，任务会显示在这里。"
              />

              <!-- Task List -->
              <ExtractionTaskList
                v-else-if="tasks.length"
                :tasks="tasks"
                :retrying-id="retryingTaskId"
                @retry="retry"
              />

              <!-- Task Pagination -->
              <nav
                v-if="taskPageCount > 1"
                class="flex items-center justify-between border-t border-border/50 pt-3 text-xs"
                aria-label="抽取任务分页"
              >
                <span class="text-muted-foreground font-medium">第 {{ taskPage }} / {{ taskPageCount }} 页，共 {{ taskTotal }} 条</span>
                <div class="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    class="rounded-lg h-7.5 text-xs shadow-2xs"
                    aria-label="任务上一页"
                    :disabled="taskLoading || taskPage <= 1"
                    @click="changeTaskPage(taskPage - 1)"
                  >
                    上一页
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    class="rounded-lg h-7.5 text-xs shadow-2xs"
                    aria-label="任务下一页"
                    :disabled="taskLoading || taskPage >= taskPageCount"
                    @click="changeTaskPage(taskPage + 1)"
                  >
                    下一页
                  </Button>
                </div>
              </nav>
            </section>
          </div>
        </template>
      </main>
    </MotionPage>
  
</template>

