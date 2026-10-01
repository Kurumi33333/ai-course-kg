<script setup lang="ts">
import { ref } from 'vue'
import KnowledgeGraph from './KnowledgeGraph.vue'
import GraphCanvasControls from './GraphCanvasControls.vue'
import type { GraphEdge, GraphNode } from '../../types'
import type { GraphNodeDetail, GraphLayoutMode } from './graphTypes'
import { getGraphNodeCategoryColor } from './graphTheme'
import AppActionLink from '../primitives/AppActionLink.vue'
import AppIconButton from '../primitives/AppIconButton.vue'
import EmptyState from '../primitives/EmptyState.vue'
import ErrorState from '../primitives/ErrorState.vue'
import { Spinner } from '../ui/spinner'

defineProps<{
  courseId: number
  nodes: GraphNode[]
  edges: GraphEdge[]
  hasGraphData: boolean
  highlightedNodeIds: number[]
  layoutMode: GraphLayoutMode
  showEdgeLabels: boolean
  loading: boolean
  selectedNode: GraphNode | null
  selectedNodeDetail: GraphNodeDetail | null
  detailLoading: boolean
  detailError: string
}>()

const emit = defineEmits<{
  'node-click': [nodeId: number]
  'canvas-click': []
}>()

const graphRef = ref<InstanceType<typeof KnowledgeGraph> | null>(null)

function nodeCategoryColor(type?: string) {
  return getGraphNodeCategoryColor(type || '概念')
}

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

defineExpose({ fitView, focusNode })
</script>

<template>
  <div
    class="graph-workspace-body"
    :data-inspecting="selectedNode && nodes.length && !loading ? true : undefined"
  >
    <div class="graph-canvas-shell">
      <div
        v-if="loading"
        class="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-card/95"
      >
        <Spinner class="size-7 text-foreground" />
        <span class="text-xs text-muted-foreground">加载图谱数据...</span>
      </div>
      <p class="graph-mobile-pan-hint">
        横向滑动画布查看完整图谱
      </p>
      <EmptyState
        v-if="!hasGraphData"
        icon="relation"
        title="暂无正式图谱"
        description="先完成候选知识审核，正式知识点和关系会显示在这里。"
        class="graph-empty-state"
      >
        <AppActionLink
          :to="`/courses/${courseId}/extraction`"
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
      <template v-else>
        <KnowledgeGraph
          ref="graphRef"
          :nodes="nodes"
          :edges="edges"
          :show-edge-labels="showEdgeLabels"
          :highlighted-node-ids="highlightedNodeIds"
          :layout-mode="layoutMode"
          :selected-node-id="selectedNode?.node_id"
          class="graph-main-canvas"
          @node-click="emit('node-click', $event)"
          @canvas-click="handleCanvasClick"
        />

        <GraphCanvasControls
          :nodes="nodes"
          :edges="edges"
          :zoom-in="zoomIn"
          :zoom-out="zoomOut"
          :fit-view="fitView"
        />
      </template>
    </div>

    <aside
      v-if="selectedNode && nodes.length && !loading"
      class="graph-inspector"
      aria-label="知识点详情"
    >
      <header class="graph-inspector-header">
        <span>知识点详情</span>
        <AppIconButton
          icon="x"
          label="取消聚焦"
          variant="ghost"
          @click="handleCanvasClick"
        />
      </header>
      <div class="graph-focus-dock-info">
        <span
          class="graph-category-badge"
          :style="{
            backgroundColor: `${nodeCategoryColor(selectedNodeDetail?.type || selectedNode?.type)}18`,
            color: nodeCategoryColor(selectedNodeDetail?.type || selectedNode?.type),
            borderColor: `${nodeCategoryColor(selectedNodeDetail?.type || selectedNode?.type)}36`,
          }"
        >
          <i
            class="graph-badge-dot"
            :style="{ backgroundColor: nodeCategoryColor(selectedNodeDetail?.type || selectedNode?.type) }"
          />
          {{ selectedNodeDetail?.type || selectedNode?.type || '知识点' }}
        </span>
        <strong class="graph-focus-title">{{ selectedNodeDetail?.name || selectedNode?.label }}</strong>
        <span
          v-if="selectedNodeDetail?.chapter || selectedNode?.chapter"
          class="graph-focus-chapter"
        >
          {{ selectedNodeDetail?.chapter || selectedNode?.chapter }}
        </span>
      </div>
      <div
        class="graph-inspector-description"
        aria-live="polite"
        :aria-busy="detailLoading"
      >
        <p
          v-if="detailLoading"
          class="graph-detail-loading"
        >
          <Spinner />正在加载知识点…
        </p>
        <ErrorState
          v-else-if="detailError"
          :message="detailError"
        />
        <template v-else>
          <h3>知识概述</h3>
          <p>{{ selectedNodeDetail?.description || '暂无知识点描述。' }}</p>
        </template>
      </div>
      <div class="graph-focus-dock-actions">
        <AppActionLink
          :to="`/nodes/${selectedNode.node_id}`"
          label="查看完整知识点"
          icon="resource"
          size="sm"
        >
          查看完整知识点
        </AppActionLink>
      </div>
    </aside>
  </div>
</template>
