<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconBookmark, IconDownload } from '@tabler/icons-vue'
import { courseApi, graphApi } from '../api'
import { errorText } from '../api/client'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LearningPathOverview from '../components/learning/LearningPathOverview.vue'
import LearningPathSkeleton from '../components/learning/LearningPathSkeleton.vue'
import LearningPathTimeline from '../components/learning/LearningPathTimeline.vue'
import { Button } from '../components/ui/button'
import { uiConfig } from '../design/tokens'
import { withMinDelay } from '../lib/utils'
import { useCourseStore } from '../stores/course.store'
import type { Course, LearningPathResponse } from '../types'

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const loading = ref(true)
const error = ref('')
const selectedNodeId = ref<number | null>(null)
const courseId = ref<number | null>(null)
const pathResult = ref<LearningPathResponse | null>(null)
const pathCourseDetails = ref<Course | null>(null)
const saved = ref(false)
const exportedUrl = ref<string | null>(null)
let exportTimer: number | null = null
let loadGeneration = 0
let loadController: AbortController | null = null

const pathNodes = computed(() => pathResult.value?.path ?? [])
const pathCourse = computed(() => (
  courseStore.courses.find((course) => course.id === courseId.value)
  ?? (pathCourseDetails.value?.id === courseId.value ? pathCourseDetails.value : null)
  ?? (courseStore.currentCourse?.id === courseId.value ? courseStore.currentCourse : null)
))
const pageTitle = computed(() => pathCourse.value?.name || '学习路径')
const targetNode = computed(() => {
  const lastNode = pathNodes.value.at(-1)
  return lastNode && lastNode.node_id === pathResult.value?.target_node_id ? lastNode : null
})
const prerequisiteCount = computed(() => Math.max(pathNodes.value.length - 1, 0))
const chapterCount = computed(() => new Set(pathNodes.value.map((node) => node.chapter).filter(Boolean)).size)
const pathSummary = computed(() => {
  const first = pathNodes.value[0]?.label
  const target = targetNode.value?.label
  if (!first || !target) return '按正式前置关系逐步完成学习。'
  return `从“${first}”开始，依次完成 ${pathNodes.value.length} 个步骤，最终掌握“${target}”。`
})
const savedPathKey = computed(() => (
  `kg-learning-path:${courseId.value ?? 'unknown'}:${selectedNodeId.value ?? 'unknown'}`
))

function loadSavedState() {
  saved.value = false
  if (!selectedNodeId.value || !courseId.value) return
  try {
    saved.value = localStorage.getItem(savedPathKey.value) === 'true'
  } catch {
    saved.value = false
  }
}

function toggleSavedState() {
  saved.value = !saved.value
  try {
    if (saved.value) localStorage.setItem(savedPathKey.value, 'true')
    else localStorage.removeItem(savedPathKey.value)
  } catch {
    // Persistence is best effort when storage is unavailable.
  }
}

function isCurrentLoad(generation: number, controller: AbortController) {
  return generation === loadGeneration && loadController === controller && !controller.signal.aborted
}

async function resolveNodeId(signal: AbortSignal, generation: number) {
  const routeNodeId = Number(route.params.nodeId)
  if (Number.isFinite(routeNodeId) && routeNodeId > 0) return { nodeId: routeNodeId, courseId: null }
  if (courseStore.courseTotal === 0 || courseStore.courses.length < courseStore.courseTotal) {
    await courseStore.loadAllCourses({ signal })
  }
  if (generation !== loadGeneration || signal.aborted) return { nodeId: null, courseId: null }
  const course = [...courseStore.courses].sort((a, b) => b.node_count - a.node_count || a.id - b.id)[0]
  if (!course) return { nodeId: null, courseId: null }
  const graph = await graphApi.graph(course.id, { signal })
  if (generation !== loadGeneration || signal.aborted) return { nodeId: null, courseId: null }
  return { nodeId: graph.nodes[0]?.node_id || null, courseId: course.id }
}

async function load() {
  const generation = ++loadGeneration
  loadController?.abort()
  const controller = new AbortController()
  loadController = controller
  loading.value = true
  error.value = ''
  courseId.value = null
  pathResult.value = null
  pathCourseDetails.value = null
  try {
    const resolved = await resolveNodeId(controller.signal, generation)
    if (!isCurrentLoad(generation, controller)) return
    const nodeId = resolved.nodeId
    courseId.value = resolved.courseId
    selectedNodeId.value = nodeId
    if (!nodeId) return
    const nextPath = await withMinDelay(graphApi.path(nodeId, { signal: controller.signal }), 350)
    if (!isCurrentLoad(generation, controller)) return
    const pathTarget = nextPath.path.at(-1)
    if (nextPath.path.length > 0 && pathTarget?.node_id !== nextPath.target_node_id) {
      throw new Error('学习路径顺序异常，请重试。')
    }
    pathResult.value = nextPath
    if (!courseId.value && pathResult.value.path[0]) {
      const detail = await graphApi.node(pathResult.value.path[0].node_id, { signal: controller.signal })
      if (!isCurrentLoad(generation, controller)) return
      courseId.value = detail.course_id
    }
    const hasCachedCourse = courseStore.courses.some((course) => course.id === courseId.value)
      || courseStore.currentCourse?.id === courseId.value
    if (courseId.value && !hasCachedCourse) {
      try {
        const detail = await courseApi.detail(courseId.value, { signal: controller.signal })
        if (!isCurrentLoad(generation, controller)) return
        pathCourseDetails.value = detail
      } catch {
        // Keep the path usable if its optional course heading cannot be loaded.
      }
    }
    if (!route.params.nodeId && isCurrentLoad(generation, controller)) await router.replace(`/learning-path/${nodeId}`)
  } catch (caught) {
    if (isCurrentLoad(generation, controller) && !controller.signal.aborted) error.value = errorText(caught)
  } finally {
    const current = isCurrentLoad(generation, controller)
    if (loadController === controller) loadController = null
    if (current) loading.value = false
  }
}

function releaseExportUrl() {
  if (!exportedUrl.value) return
  URL.revokeObjectURL(exportedUrl.value)
  exportedUrl.value = null
  exportTimer = null
}

function exportPath() {
  if (!pathNodes.value.length) return
  releaseExportUrl()
  const content = pathNodes.value.map((node, index) => `${index + 1}. ${node.label}（${node.type}）`).join('\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  exportedUrl.value = url
  const link = document.createElement('a')
  link.href = url
  link.download = `${targetNode.value?.label || '学习目标'}学习路径.txt`
  link.click()
  exportTimer = window.setTimeout(releaseExportUrl, uiConfig.exportReleaseDelayMs)
}

watch(() => route.params.nodeId, load)
watch([courseId, selectedNodeId], loadSavedState, { immediate: true })
onMounted(load)
onBeforeUnmount(() => {
  loadGeneration += 1
  loadController?.abort()
  loadController = null
  if (exportTimer !== null) window.clearTimeout(exportTimer)
  releaseExportUrl()
})
</script>

<template>
  <MotionPage>
    <main class="workspace-page learning-path-page">
      <PageHeader
        class="learning-path-page-header"
        eyebrow="学习路径"
        :title="pageTitle"
      >
        <template #actions>
          <div
            v-if="pathNodes.length"
            class="learning-path-actions"
          >
            <Button
              variant="ghost"
              :aria-label="saved ? '已标记本次学习路径' : '标记本次学习路径'"
              :aria-pressed="saved"
              @click="toggleSavedState"
            >
              <IconBookmark
                class="size-4"
                :class="{ 'fill-current': saved }"
              />
              <span>{{ saved ? '已标记' : '标记路径' }}</span>
            </Button>
            <Button
              variant="ghost"
              @click="exportPath"
            >
              <IconDownload class="size-4" />
              <span>导出路径</span>
            </Button>
          </div>
        </template>
      </PageHeader>

      <ErrorState
        v-if="error"
        class="mb-4"
        :message="error"
        show-retry
        @retry="load"
      />

      <LearningPathSkeleton v-if="loading" />

      <EmptyState
        v-else-if="!pathResult || !pathNodes.length"
        icon="path"
        title="暂无可用推荐路径"
        description="当前目标没有正式前置关系，系统无法生成学习路径。请先从知识图谱选择有前置关系的知识点。"
      >
        <AppActionLink
          :to="courseId ? `/courses/${courseId}/graph` : '/courses'"
          label="从知识图谱选择目标"
          icon="graph"
        >
          从知识图谱选择目标
        </AppActionLink>
      </EmptyState>

      <template v-else>
        <LearningPathOverview
          :path-length="pathNodes.length"
          :prerequisite-count="prerequisiteCount"
          :chapter-count="chapterCount"
          :target-node="targetNode"
          :summary="pathSummary"
        >
          <template #actions>
            <AppActionLink
              :to="`/nodes/${pathNodes[0].node_id}`"
              label="开始学习路径"
              icon="play"
              size="lg"
            >
              开始第一步
            </AppActionLink>
          </template>
        </LearningPathOverview>
        <LearningPathTimeline
          :path-nodes="pathNodes"
          :target-node-id="targetNode?.node_id"
        />
      </template>
    </main>
  </MotionPage>
</template>
