<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconBookmark } from '@tabler/icons-vue'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LearningPathGuide from '../components/learning/LearningPathGuide.vue'
import LearningPathOverview from '../components/learning/LearningPathOverview.vue'
import LearningPathSkeleton from '../components/learning/LearningPathSkeleton.vue'
import LearningPathTimeline from '../components/learning/LearningPathTimeline.vue'
import { Button } from '../components/ui/button'
import { uiConfig } from '../design/tokens'
import { withMinDelay } from '../lib/utils'
import { useCourseStore } from '../stores/course.store'
import type { LearningPathResponse } from '../types'

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const loading = ref(true)
const error = ref('')
const selectedNodeId = ref<number | null>(null)
const courseId = ref<number | null>(null)
const pathResult = ref<LearningPathResponse | null>(null)
const saved = ref(false)
const exportedUrl = ref<string | null>(null)
let exportTimer: number | null = null
let loadGeneration = 0
let loadController: AbortController | null = null

const pathNodes = computed(() => pathResult.value?.path ?? [])
const targetNode = computed(() => {
  const lastNode = pathNodes.value.at(-1)
  return lastNode && lastNode.node_id === pathResult.value?.target_node_id ? lastNode : null
})
const prerequisiteCount = computed(() => Math.max(pathNodes.value.length - 1, 0))
const chapterCount = computed(() => new Set(pathNodes.value.map((node) => node.chapter).filter(Boolean)).size)
const prerequisiteNodes = computed(() => {
  if (!targetNode.value) return []
  return pathNodes.value.slice(0, -1).slice(0, 3)
})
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
    <main class="workspace-page">
      <PageHeader
        eyebrow="学习规划"
        :title="`掌握${targetNode?.label || '课程知识'}`"
        :description="pathSummary"
      >
        <template #actions>
          <div class="flex items-center gap-2.5">
            <span class="inline-flex items-center rounded-full border border-border/70 bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              系统推荐
            </span>
            <template v-if="pathNodes.length">
              <AppActionLink
                :to="`/nodes/${pathNodes[0].node_id}`"
                label="开始学习路径"
                icon="play"
                size="default"
              >
                开始第一步
              </AppActionLink>
              <Button
                variant="outline"
                size="default"
                :aria-label="saved ? '已标记本次学习路径' : '标记本次学习路径'"
                @click="toggleSavedState"
              >
                <IconBookmark
                  class="size-4"
                  :class="{ 'fill-current text-foreground': saved }"
                />
                <span>{{ saved ? '已标记' : '标记路径' }}</span>
              </Button>
            </template>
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
          :target-type="targetNode?.type"
        />
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <LearningPathTimeline
            :path-nodes="pathNodes"
            :target-node-id="targetNode?.node_id"
          />
          <LearningPathGuide
            :prerequisite-nodes="prerequisiteNodes"
            :target-node="targetNode"
            :course-id="courseId"
            @export="exportPath"
          />
        </div>
      </template>
    </main>
  </MotionPage>
</template>
