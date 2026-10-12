<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import GraphCanvasWorkspace from '../components/graph/GraphCanvasWorkspace.vue'
import GraphCommandBar from '../components/graph/GraphCommandBar.vue'
import type { GraphLayoutMode } from '../components/graph/graphTypes'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { vSmoothCorner } from '../directives/smoothCorner'
import { useGraphWorkspace } from '../composables/useGraphWorkspace'
import { useCourseStore } from '../stores/course.store'
import { courseRoutes, parsePositiveRouteId, routePaths } from '../lib/routes'
import { knowledgeNodeTypes } from '../domain/graphModel'
import type { GraphNode, GraphResponse } from '../types'

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const courseId = computed(() => parsePositiveRouteId(route.params.courseId) ?? 0)
const {
  currentCourse,
  detailError,
  detailLoading,
  error,
  graph,
  load: loadGraph,
  loadNodeDetail,
  loading,
  selectedNodeDetail,
  clearNodeDetail,
  dispose,
} = useGraphWorkspace(courseId)
const graphCanvasRef = ref<InstanceType<typeof GraphCanvasWorkspace> | null>(null)
const graphShell = ref<HTMLElement | null>(null)
const layoutMode = ref<GraphLayoutMode>('antv-dagre')
const nodeTypes = computed(() => {
  const presentTypes = new Set(graph.value.nodes.map((node) => node.type))
  const knownTypeSet = new Set<string>(knowledgeNodeTypes)
  const knownTypes = knowledgeNodeTypes.filter((type) => presentTypes.has(type))
  const additionalTypes = [...presentTypes]
    .filter((type) => !knownTypeSet.has(type))
    .sort((left, right) => left.localeCompare(right, 'zh-CN'))

  return [...knownTypes, ...additionalTypes]
})
const selectedTypes = ref<string[]>([...knowledgeNodeTypes])
const selectedNode = ref<GraphNode | null>(null)
const nodeDetailOpen = ref(false)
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
const displayGraph = computed<GraphResponse>(() => {
  const nodes = graph.value.nodes.filter((node) => selectedTypes.value.includes(node.type))
  const nodeIds = new Set(nodes.map((node) => node.id))
  return {
    nodes,
    edges: graph.value.edges.filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)),
  }
})

function restorePagePosition(position: { left: number; top: number }) {
  nextTick(() => {
    requestAnimationFrame(() => {
      if (window.scrollX === position.left && window.scrollY === position.top) return
      window.scrollTo({ left: position.left, top: position.top, behavior: 'auto' })
    })
  })
}

async function load() {
  selectedNode.value = null
  nodeDetailOpen.value = false
  selectedTypes.value = [...nodeTypes.value]
  const graphResponse = await loadGraph()
  if (graphResponse) selectedTypes.value = [...nodeTypes.value]
}

function changeCourse(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number') return
  const id = parsePositiveRouteId(value)
  if (id !== null && id !== courseId.value) void router.push(courseRoutes.graph(id))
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
  selectedNode.value = node
  nodeDetailOpen.value = true
  graphCanvasRef.value?.focusNode(nodeId)
  try {
    await loadNodeDetail(nodeId)
  } finally {
    restorePagePosition(pagePosition)
  }
}

function handleCanvasClick() {
  nodeDetailOpen.value = false
  if (selectedNode.value) {
    selectedNode.value = null
    clearNodeDetail()
    graphCanvasRef.value?.fitView()
  }
}

watch(() => route.params.courseId, load)
onMounted(load)
onBeforeUnmount(dispose)
</script>

<template>
  <MotionPage>
    <LoadingState
      v-if="loading"
      placement="page"
      label="加载图谱数据"
    />
    <main
      v-else
      class="workspace-page graph-page-container graph-page-optimized"
    >
      <PageHeader
        class="graph-page-heading"
        eyebrow="课程知识结构"
        title="知识图谱"
        :description="currentCourse?.name || '当前课程'"
      >
        <template #actions>
          <div
            v-if="graphSummary.nodes || graphSummary.relations"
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
            :to="routePaths.courses"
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
        class="graph-workspace"
      >
        <GraphCommandBar
          :course-options="courseOptions"
          :course-value="String(courseId)"
          :course-name="currentCourse?.name"
          :has-graph-data="graph.nodes.length > 0"
          :layout-mode="layoutMode"
          :layout-options="layoutOptions"
          @change-course="changeCourse"
          @change-layout="changeLayout"
          @reload="load"
          @fullscreen="fullscreen"
        />
        <GraphCanvasWorkspace
          ref="graphCanvasRef"
          :course-id="courseId"
          :nodes="displayGraph.nodes"
          :edges="displayGraph.edges"
          :node-type-counts="nodeTypeCounts"
          :total-node-count="graph.nodes.length"
          :visible-node-count="displayGraph.nodes.length"
          :node-types="nodeTypes"
          :selected-types="selectedTypes"
          :has-graph-data="graph.nodes.length > 0"
          :layout-mode="layoutMode"
          :selected-node="selectedNode"
          :selected-node-detail="selectedNodeDetail"
          :detail-open="nodeDetailOpen"
          :detail-loading="detailLoading"
          :detail-error="detailError"
          @node-click="openNode"
          @canvas-click="handleCanvasClick"
          @update:detail-open="nodeDetailOpen = $event"
          @toggle-type="toggleType"
          @toggle-all-types="toggleAllTypes"
        />
      </section>
    </main>
  </MotionPage>
</template>

<style src="../styles/domains/graph-composition.css"></style>
<style src="../styles/domains/graph.css"></style>
