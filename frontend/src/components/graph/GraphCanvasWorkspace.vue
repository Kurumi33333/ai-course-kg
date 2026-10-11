<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { LazyKnowledgeGraph } from './lazyKnowledgeGraph'
import GraphCanvasControls from './GraphCanvasControls.vue'
import GraphNodeInspector from './GraphNodeInspector.vue'
import GraphNodeTypeFilters from './GraphNodeTypeFilters.vue'
import type { GraphEdge, GraphNode, GraphNodeDetail } from '../../types'
import type { GraphLayoutMode } from './graphTypes'
import { getRelatedGraphNodes } from '../../domain/graphModel'
import AppActionLink from '../primitives/AppActionLink.vue'
import EmptyState from '../primitives/EmptyState.vue'
import { courseRoutes } from '@/lib/routes'

const props = defineProps<{
  courseId: number
  nodes: GraphNode[]
  edges: GraphEdge[]
  nodeTypeCounts: Readonly<Record<string, number>>
  totalNodeCount: number
  visibleNodeCount: number
  nodeTypes: readonly string[]
  selectedTypes: readonly string[]
  hasGraphData: boolean
  layoutMode: GraphLayoutMode
  selectedNode: GraphNode | null
  selectedNodeDetail: GraphNodeDetail | null
  detailOpen: boolean
  detailLoading: boolean
  detailError: string
}>()

const emit = defineEmits<{
  'node-click': [nodeId: number]
  'canvas-click': []
  'update:detail-open': [open: boolean]
  'toggle-type': [type: string]
  'toggle-all-types': []
}>()

function closeInspectorOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || !props.detailOpen) return
  event.preventDefault()
  emit('update:detail-open', false)
}

watch(() => props.detailOpen, (open, _, onCleanup) => {
  if (!open) return
  window.addEventListener('keydown', closeInspectorOnEscape)
  onCleanup(() => window.removeEventListener('keydown', closeInspectorOnEscape))
})

const graphRef = ref<InstanceType<typeof LazyKnowledgeGraph> | null>(null)
const graphScrollRef = ref<HTMLDivElement | null>(null)
let initialMobileCenterApplied = false

const relatedNodes = computed(() => getRelatedGraphNodes(
  props.selectedNode,
  props.selectedNodeDetail,
  props.edges,
  props.nodes,
))

function handleCanvasClick() {
  emit('canvas-click')
}

function fitView() {
  graphRef.value?.fitView()
}

function zoomIn() {
  graphRef.value?.zoomIn()
}

function zoomOut() {
  graphRef.value?.zoomOut()
}

function focusNode(nodeId: number) {
  graphRef.value?.focusNode(nodeId)
}

function centerInitialMobileCanvas() {
  if (
    initialMobileCenterApplied
    || !props.hasGraphData
    || !window.matchMedia('(max-width: 700px)').matches
  ) return

  requestAnimationFrame(() => {
    const canvas = graphScrollRef.value
    if (!canvas || initialMobileCenterApplied) return
    canvas.scrollLeft = Math.max(0, (canvas.scrollWidth - canvas.clientWidth) / 2)
    initialMobileCenterApplied = true
  })
}

onMounted(centerInitialMobileCanvas)
watch(() => props.hasGraphData, (ready) => {
  if (ready) void nextTick(centerInitialMobileCanvas)
})

defineExpose({ fitView, focusNode })
</script>

<template>
  <div
    class="graph-workspace-body"
    :data-panel="!hasGraphData ? 'empty' : detailOpen && selectedNode ? 'inspector' : 'filters'"
  >
    <aside
      v-if="hasGraphData"
      class="graph-type-sidebar"
      :class="{ 'graph-node-inspector': detailOpen && selectedNode }"
      :aria-label="detailOpen && selectedNode ? '知识点详情与筛选' : '节点类型筛选'"
    >
      <GraphNodeInspector
        v-if="detailOpen && selectedNode"
        :selected-node="selectedNode"
        :selected-node-detail="selectedNodeDetail"
        :related-nodes="relatedNodes"
        :loading="detailLoading"
        :error="detailError"
        @close="emit('update:detail-open', false)"
      />

      <GraphNodeTypeFilters
        :node-types="nodeTypes"
        :selected-types="selectedTypes"
        :node-type-counts="nodeTypeCounts"
        :total-node-count="totalNodeCount"
        :visible-node-count="visibleNodeCount"
        @toggle-type="emit('toggle-type', $event)"
        @toggle-all-types="emit('toggle-all-types')"
      />
    </aside>
    <div class="graph-canvas-shell">
      <p
        v-if="hasGraphData"
        class="graph-mobile-pan-hint"
      >
        <span class="graph-mobile-pan-hint__desktop">悬停连线查看关系类型</span>
        <span class="graph-mobile-pan-hint__mobile">点选节点查看相邻关系 · 横向滑动画布</span>
      </p>
      <EmptyState
        v-if="!hasGraphData"
        icon="relation"
        title="暂无正式图谱"
        description="先完成候选知识审核，正式知识点和关系会显示在这里。"
        class="graph-empty-state"
      >
        <AppActionLink
          :to="courseRoutes.extraction(courseId)"
          label="前往抽取审核"
          icon="extraction"
        >
          前往抽取审核
        </AppActionLink>
      </EmptyState>
      <div
        v-else-if="!nodes.length"
        class="graph-filter-empty-state"
        role="status"
      >
        <strong>当前筛选没有匹配的知识点</strong>
        <p>调整节点类型筛选，图谱会显示匹配的知识点和关系。</p>
      </div>
      <div
        v-else
        ref="graphScrollRef"
        class="graph-canvas-scroll"
      >
        <LazyKnowledgeGraph
          ref="graphRef"
          :nodes="nodes"
          :edges="edges"
          :layout-mode="layoutMode"
          :selected-node-id="selectedNode?.node_id"
          class="graph-main-canvas"
          @node-click="emit('node-click', $event)"
          @canvas-click="handleCanvasClick"
        />
      </div>
      <GraphCanvasControls
        v-if="hasGraphData && nodes.length"
        :nodes="nodes"
        :edges="edges"
        :zoom-in="zoomIn"
        :zoom-out="zoomOut"
        :fit-view="fitView"
      />
    </div>
  </div>
</template>
