<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { useTheme } from '../../composables/useTheme'
import { useKnowledgeGraphRenderer } from '../../composables/useKnowledgeGraphRenderer'
import type { GraphEdge, GraphNode } from '../../types'
import { createGraphNodeTheme } from './graphTheme'

const props = withDefaults(defineProps<{
  nodes: GraphNode[]
  edges: GraphEdge[]
  highlightedNodeIds?: number[]
  layoutMode?: 'circular' | 'force' | 'preset' | 'd3-force' | 'antv-dagre' | 'radial'
  appearance?: 'default' | 'soft' | 'cluster'
  showEdgeLabels?: boolean
  interactive?: boolean
  accessibleNodes?: boolean
  selectedNodeId?: number | null
}>(), {
  highlightedNodeIds: () => [],
  layoutMode: 'force',
  appearance: 'default',
  showEdgeLabels: true,
  interactive: true,
  accessibleNodes: true,
  selectedNodeId: null,
})
const emit = defineEmits<{
  nodeClick: [nodeId: number]
  edgeClick: [relationId: number]
  canvasClick: []
}>()
const { isDark } = useTheme()
const container = ref<HTMLDivElement | null>(null)
const accessibleNodeRefs = new Map<number, HTMLElement>()
const accessibleNodeIndex = ref(0)

function setAccessibleNodeRef(nodeId: number, value: unknown) {
  const element = value instanceof HTMLElement
    ? value
    : (value as { $el?: HTMLElement } | null)?.$el?.querySelector<HTMLElement>('button')
  if (element) accessibleNodeRefs.set(nodeId, element)
  else accessibleNodeRefs.delete(nodeId)
}

function selectNode(node: GraphNode) {
  accessibleNodeIndex.value = Math.max(0, props.nodes.findIndex((item) => item.node_id === node.node_id))
  emit('nodeClick', node.node_id)
}

function moveAccessibleNode(event: KeyboardEvent, index: number) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    const node = props.nodes[index]
    if (node) selectNode(node)
    return
  }
  if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const nextIndex = event.key === 'Home'
    ? 0
    : event.key === 'End'
      ? props.nodes.length - 1
      : event.key === 'ArrowDown' || event.key === 'ArrowRight'
        ? Math.min(props.nodes.length - 1, index + 1)
        : Math.max(0, index - 1)
  accessibleNodeIndex.value = Math.max(0, nextIndex)
  const nextNode = props.nodes[accessibleNodeIndex.value]
  if (nextNode) {
    nextTick(() => {
      const element = accessibleNodeRefs.get(nextNode.node_id)
      element?.focus({ preventScroll: true })
      element?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
  }
}

function nodeAccent(type: string) {
  return createGraphNodeTheme(type, isDark.value).accent
}

const {
  showZoomHint,
  zoomIn,
  zoomOut,
  fitView,
  focusNode,
} = useKnowledgeGraphRenderer(props, isDark, container, {
  nodeClick: (nodeId) => {
    const node = props.nodes.find((item) => item.node_id === nodeId)
    if (node) selectNode(node)
  },
  edgeClick: (relationId) => emit('edgeClick', relationId),
  canvasClick: () => emit('canvasClick'),
})

watch(() => props.nodes, () => {
  accessibleNodeIndex.value = 0
}, { deep: true })
watch(() => props.selectedNodeId, (nodeId) => {
  const index = props.nodes.findIndex((node) => node.node_id === nodeId)
  if (index >= 0) accessibleNodeIndex.value = index
})

defineExpose({ zoomIn, zoomOut, fitView, focusNode })
</script>

<template>
  <div class="knowledge-graph">
    <div
      ref="container"
      class="knowledge-graph-canvas"
      aria-label="知识图谱画布"
      aria-describedby="knowledge-graph-help"
    />
    <Transition name="fade">
      <div
        v-if="showZoomHint"
        class="knowledge-graph-zoom-hint"
        aria-live="polite"
      >
        按住 Ctrl 或 ⌘ 滚轮以缩放图谱
      </div>
    </Transition>
    <p
      id="knowledge-graph-help"
      class="sr-only"
    >
      画布支持拖动和缩放。使用下方节点列表选择知识点。
    </p>
    <div
      v-if="accessibleNodes"
      class="knowledge-graph-accessible-list"
      aria-label="知识图谱节点列表"
    >
      <Button
        v-for="(node, index) in nodes"
        :key="node.node_id"
        :ref="(value) => setAccessibleNodeRef(node.node_id, value)"
        type="button"
        variant="ghost"
        size="sm"
        :tabindex="index === accessibleNodeIndex ? 0 : -1"
        class="knowledge-graph-accessible-node"
        :aria-label="`选择知识点：${node.label}（${node.type}）`"
        :aria-pressed="selectedNodeId === node.node_id"
        :data-selected="selectedNodeId === node.node_id ? 'true' : undefined"
        @focus="accessibleNodeIndex = index"
        @keydown="moveAccessibleNode($event, index)"
        @click="selectNode(node)"
      >
        <span
          class="knowledge-node-chip-dot"
          :style="{ backgroundColor: nodeAccent(node.type) }"
        />
        <span>{{ node.label }}</span>
      </Button>
    </div>
  </div>
</template>
