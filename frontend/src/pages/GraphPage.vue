<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseApi, graphApi } from '../api'
import { errorText } from '../api/client'
import GraphCanvasWorkspace from '../components/graph/GraphCanvasWorkspace.vue'
import GraphCommandBar from '../components/graph/GraphCommandBar.vue'
import type { GraphLayoutMode, GraphNodeDetail } from '../components/graph/graphTypes'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import { vSmoothCorner } from '../directives/smoothCorner'
import { withMinDelay } from '../lib/utils'
import { useCourseStore } from '../stores/course.store'
import type { GraphNode, GraphResponse } from '../types'

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const graphCanvasRef = ref<InstanceType<typeof GraphCanvasWorkspace> | null>(null)
const graphShell = ref<HTMLElement | null>(null)
const graph = ref<GraphResponse>({ nodes: [], edges: [] })
const loading = ref(true)
const error = ref('')
const detailError = ref('')
const query = ref('')
const layoutMode = ref<GraphLayoutMode>('antv-dagre')
const showEdgeLabels = ref(false)
const defaultNodeTypes = ['概念', '算法', '模型', '应用', '章节'] as const
const nodeTypes = computed(() => {
  const types = new Set<string>(defaultNodeTypes)
  graph.value.nodes.forEach((node) => types.add(node.type))
  return [...types]
})
const selectedTypes = ref<string[]>([...defaultNodeTypes])
const selectedNode = ref<GraphNode | null>(null)
const selectedNodeDetail = ref<GraphNodeDetail | null>(null)
const nodeDetailOpen = ref(false)
const detailLoading = ref(false)
const courseId = computed(() => Number(route.params.courseId))
const currentCourse = computed(() => (
  courseStore.currentCourse?.id === courseId.value ? courseStore.currentCourse : null
))
const graphSummary = computed(() => ({
  nodes: graph.value.nodes.length,
  relations: graph.value.edges.length,
}))
const courseOptions = computed(() => courseStore.courses.map((course) => ({
  value: String(course.id),
  label: course.name,
})))
const layoutOptions = [
  { value: 'antv-dagre', label: '知识分层树 (DAG)' },
  { value: 'force', label: '力导向星云' },
  { value: 'radial', label: '辐射向心' },
  { value: 'circular', label: '环形星状' },
] as const
const nodeTypeCounts = computed(() => Object.fromEntries(
  nodeTypes.value.map((type) => [type, graph.value.nodes.filter((node) => node.type === type).length]),
))
const highlighted = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  const ids = graph.value.nodes
    .filter((node) => keyword && `${node.label} ${node.type} ${node.chapter || ''}`.toLowerCase().includes(keyword))
    .map((node) => node.node_id)
  if (selectedNode.value && !ids.includes(selectedNode.value.node_id)) ids.push(selectedNode.value.node_id)
  return ids
})
const displayGraph = computed<GraphResponse>(() => {
  const nodes = graph.value.nodes.filter((node) => selectedTypes.value.includes(node.type))
  const nodeIds = new Set(nodes.map((node) => node.id))
  return {
    nodes,
    edges: graph.value.edges.filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)),
  }
})

let courseLoadVersion = 0
let courseLoadController: AbortController | null = null
let nodeDetailVersion = 0
let nodeDetailController: AbortController | null = null

function isCurrentCourseLoad(version: number, requestedCourseId: number) {
  return version === courseLoadVersion && requestedCourseId === courseId.value
}

function isCurrentNodeDetail(version: number, requestedCourseId: number, courseVersion: number) {
  return version === nodeDetailVersion
    && courseVersion === courseLoadVersion
    && requestedCourseId === courseId.value
}

function abortNodeDetail() {
  nodeDetailVersion += 1
  nodeDetailController?.abort()
  nodeDetailController = null
  detailLoading.value = false
}

function restorePagePosition(position: { left: number; top: number }) {
  nextTick(() => {
    requestAnimationFrame(() => {
      if (window.scrollX === position.left && window.scrollY === position.top) return
      window.scrollTo({ left: position.left, top: position.top, behavior: 'auto' })
    })
  })
}

async function load() {
  const requestedCourseId = courseId.value
  const version = ++courseLoadVersion
  courseLoadController?.abort()
  const controller = new AbortController()
  courseLoadController = controller
  abortNodeDetail()
  loading.value = true
  error.value = ''
  courseStore.currentCourse = null
  graph.value = { nodes: [], edges: [] }
  selectedTypes.value = [...nodeTypes.value]
  selectedNode.value = null
  selectedNodeDetail.value = null
  nodeDetailOpen.value = false
  try {
    const [allCourses, course] = await Promise.all([
      courseStore.loadAllCourses({ signal: controller.signal }),
      courseApi.detail(requestedCourseId, { signal: controller.signal }),
    ])
    if (!allCourses || !isCurrentCourseLoad(version, requestedCourseId) || controller.signal.aborted) return
    courseStore.currentCourse = course
    const graphResponse = await withMinDelay(graphApi.graph(requestedCourseId, { signal: controller.signal }), 350)
    if (!isCurrentCourseLoad(version, requestedCourseId) || controller.signal.aborted) return
    graph.value = graphResponse
    selectedTypes.value = [...nodeTypes.value]
  } catch (caught) {
    if (isCurrentCourseLoad(version, requestedCourseId) && !controller.signal.aborted) error.value = errorText(caught)
  } finally {
    if (courseLoadController === controller) courseLoadController = null
    if (isCurrentCourseLoad(version, requestedCourseId)) loading.value = false
  }
}

function changeCourse(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number') return
  const id = Number(value)
  if (id && id !== courseId.value) void router.push(`/courses/${id}/graph`)
}

function changeLayout(value: unknown) {
  if (value === 'circular' || value === 'force' || value === 'antv-dagre' || value === 'radial') {
    layoutMode.value = value
  }
}

function toggleType(type: string) {
  selectedTypes.value = selectedTypes.value.includes(type)
    ? selectedTypes.value.filter((item) => item !== type)
    : [...selectedTypes.value, type]
}

function toggleAllTypes() {
  selectedTypes.value = nodeTypes.value.every((type) => selectedTypes.value.includes(type))
    ? []
    : [...nodeTypes.value]
}

async function fullscreen() {
  if (!graphShell.value) return
  if (document.fullscreenElement) await document.exitFullscreen()
  else await graphShell.value.requestFullscreen()
  await nextTick()
  graphCanvasRef.value?.fitView()
}

async function openNode(nodeId: number) {
  const node = graph.value.nodes.find((item) => item.node_id === nodeId)
  if (!node) return
  const pagePosition = { left: window.scrollX, top: window.scrollY }
  const requestedCourseId = courseId.value
  const courseVersion = courseLoadVersion
  const version = ++nodeDetailVersion
  nodeDetailController?.abort()
  const controller = new AbortController()
  nodeDetailController = controller
  selectedNode.value = node
  selectedNodeDetail.value = null
  nodeDetailOpen.value = true
  detailError.value = ''
  detailLoading.value = true
  graphCanvasRef.value?.focusNode(nodeId)
  try {
    const detail = await graphApi.node(nodeId, { signal: controller.signal })
    if (!isCurrentNodeDetail(version, requestedCourseId, courseVersion) || controller.signal.aborted) return
    selectedNodeDetail.value = detail as GraphNodeDetail
  } catch (caught) {
    if (isCurrentNodeDetail(version, requestedCourseId, courseVersion) && !controller.signal.aborted) detailError.value = errorText(caught)
  } finally {
    if (nodeDetailController === controller) {
      nodeDetailController = null
      if (isCurrentNodeDetail(version, requestedCourseId, courseVersion)) detailLoading.value = false
    }
    restorePagePosition(pagePosition)
  }
}

function handleCanvasClick() {
  nodeDetailOpen.value = false
  if (selectedNode.value) {
    selectedNode.value = null
    selectedNodeDetail.value = null
    graphCanvasRef.value?.fitView()
  }
}

watch(() => route.params.courseId, load)
onMounted(load)
onBeforeUnmount(() => {
  courseLoadVersion += 1
  courseLoadController?.abort()
  courseLoadController = null
  abortNodeDetail()
})
</script>

<template>
  <MotionPage>
    <PageContainer class="graph-page-container graph-page-optimized">
      <PageHeader
        class="graph-page-heading"
        eyebrow="知识空间"
        title="知识图谱"
        :description="`${currentCourse?.name || '当前课程'} · 探索课程概念、算法与关系。`"
      >
        <template #actions>
          <div
            class="graph-page-summary"
            aria-label="图谱概览"
          >
            <span><strong>{{ graphSummary.nodes }}</strong><small>知识点</small></span>
            <span><strong>{{ graphSummary.relations }}</strong><small>知识关系</small></span>
          </div>
        </template>
      </PageHeader>

      <ErrorState
        v-if="error"
        class="mb-4"
        :message="error"
        show-retry
        @retry="load"
      >
        <template #actions>
          <AppActionLink
            to="/courses"
            label="返回课程管理"
            icon="back"
          >
            返回课程管理
          </AppActionLink>
        </template>
      </ErrorState>
      <section
        v-if="!error"
        ref="graphShell"
        v-smooth-corner
        class="graph-workspace app-frosted-surface"
      >
        <GraphCommandBar
          :course-options="courseOptions"
          :course-value="String(courseId)"
          :course-name="currentCourse?.name"
          :query="query"
          :highlighted-count="highlighted.length"
          :node-type-counts="nodeTypeCounts"
          :total-node-count="graph.nodes.length"
          :visible-node-count="displayGraph.nodes.length"
          :layout-mode="layoutMode"
          :layout-options="layoutOptions"
          :node-types="nodeTypes"
          :selected-types="selectedTypes"
          :loading="loading"
          :show-edge-labels="showEdgeLabels"
          @update:query="query = $event"
          @change-course="changeCourse"
          @change-layout="changeLayout"
          @toggle-type="toggleType"
          @toggle-all-types="toggleAllTypes"
          @reload="load"
          @fullscreen="fullscreen"
          @toggle-edge-labels="showEdgeLabels = !showEdgeLabels"
        />
        <GraphCanvasWorkspace
          ref="graphCanvasRef"
          :course-id="courseId"
          :nodes="displayGraph.nodes"
          :edges="displayGraph.edges"
          :has-graph-data="graph.nodes.length > 0"
          :highlighted-node-ids="highlighted"
          :layout-mode="layoutMode"
          :show-edge-labels="showEdgeLabels"
          :loading="loading"
          :selected-node="selectedNode"
          :selected-node-detail="selectedNodeDetail"
          :detail-open="nodeDetailOpen"
          :detail-loading="detailLoading"
          :detail-error="detailError"
          @node-click="openNode"
          @canvas-click="handleCanvasClick"
          @update:detail-open="nodeDetailOpen = $event"
        />
      </section>
    </PageContainer>
  </MotionPage>
</template>
