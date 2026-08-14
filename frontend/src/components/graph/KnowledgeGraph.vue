<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { graphDesign, graphPalette } from '../../design/tokens'
import type { GraphEdge, GraphNode } from '../../types'
import { EdgeEvent, Graph, NodeEvent } from '../../vendor/g6Runtime'

const props = withDefaults(defineProps<{
  nodes: GraphNode[]
  edges: GraphEdge[]
  highlightedNodeIds?: number[]
  layoutMode?: 'circular' | 'force' | 'preset'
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
const emit = defineEmits<{ nodeClick: [nodeId: number]; edgeClick: [relationId: number] }>()
const container = ref<HTMLDivElement | null>(null)
const accessibleNodeRefs = new Map<number, HTMLElement>()
const accessibleNodeIndex = ref(0)
let graph: Graph | null = null
let renderVersion = 0
let resizeObserver: ResizeObserver | null = null
let resizeFrame: number | null = null

type VisualGraphNode = GraphNode & {
  x?: number
  y?: number
  color?: string
  size?: [number, number]
  central?: boolean
}
type VisualGraphEdge = GraphEdge & { lineWidth?: number }

function fitGraphView(instance: Graph | null) {
  if (!instance) return
  instance.fitView()
  instance.fitCenter()
}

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

function removeCanvasTabStops() {
  container.value?.querySelectorAll<HTMLElement>('[tabindex]').forEach((element) => {
    if (!element.closest('.knowledge-graph-accessible-list')) element.removeAttribute('tabindex')
  })
}

async function renderGraph() {
  const version = ++renderVersion
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  if (!container.value || !container.value.isConnected || version !== renderVersion) return
  graph?.destroy()
  const highlighted = new Set((props.highlightedNodeIds || []).map((id) => `node-${id}`))
  const selectedGraphNodeId = props.selectedNodeId ? `node-${props.selectedNodeId}` : null
  const isPreset = props.layoutMode === 'preset'
  const isSoft = props.appearance === 'soft' || props.appearance === 'cluster'
  const viewportWidth = container.value.clientWidth || graphDesign.layoutReferenceWidth
  const viewportScale = Math.min(1, Math.max(0.62, viewportWidth / graphDesign.layoutReferenceWidth))
  const viewportPadding = viewportWidth < graphDesign.compactViewportWidth
    ? graphDesign.compactViewportPadding
    : Math.round(graphDesign.viewportPadding * viewportScale)
  const circularRadius = Math.max(
    graphDesign.minCircularRadius,
    Math.round(graphDesign.circularRadius * viewportScale),
  )
  const forceLinkDistance = Math.round(
    Math.max(graphDesign.compactForceLinkDistance, graphDesign.forceLinkDistance * viewportScale),
  )
  const forceNodeStrength = Math.round(
    Math.max(graphDesign.compactForceNodeStrength, graphDesign.forceNodeStrength * viewportScale),
  )
  const localGraph = new Graph({
    container: container.value,
    autoFit: 'view',
    padding: viewportPadding,
    data: {
      nodes: props.nodes.map((node) => {
        const visualNode = node as VisualGraphNode
        return {
          id: node.id,
          type: isPreset ? 'rect' : 'circle',
          data: node,
          style: {
            labelText: node.label,
            x: visualNode.x,
            y: visualNode.y,
            size: isPreset
              ? visualNode.size || [graphDesign.presetNodeWidth, graphDesign.presetNodeHeight]
              : node.type === '章节'
                ? graphDesign.forceNodeSize
                : graphDesign.forceNodeSize - 8,
            radius: visualNode.central ? graphDesign.presetCenterNodeRadius : graphDesign.presetNodeRadius,
            fill: visualNode.central || highlighted.has(node.id) || highlighted.has(`node-${node.node_id}`) ? graphPalette.central : visualNode.color || nodeColor(node.type),
            stroke: isSoft && !visualNode.central ? graphPalette.softNodeStroke : graphPalette.nodeStroke,
            lineWidth: isSoft ? 1.2 : isPreset ? 3 : 2,
            labelFill: isPreset && (!isSoft || visualNode.central) ? graphPalette.labelOnColor : graphPalette.label,
            labelFontSize: isPreset ? 13 : 10,
            labelFontWeight: visualNode.central ? 800 : 600,
            labelPlacement: isPreset ? 'center' : 'bottom',
            labelOffsetY: isPreset ? 0 : graphDesign.nodeLabelOffset,
            labelTextAlign: 'center',
            labelTextBaseline: 'middle',
            labelZIndex: 2,
            shadowColor: graphPalette.nodeShadow,
            shadowBlur: highlighted.has(node.id) || highlighted.has(`node-${node.node_id}`) ? 24 : 12,
            shadowOffsetY: 3,
          },
        }
      }),
      edges: props.edges.map((edge) => {
        const visualEdge = edge as VisualGraphEdge
        const selectedEdge = Boolean(
          selectedGraphNodeId
          && (edge.source === selectedGraphNodeId || edge.target === selectedGraphNodeId),
        )
        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: 'line',
          data: edge,
          style: {
            labelText: props.appearance !== 'soft' && (props.showEdgeLabels || selectedEdge)
              ? relationLabel(edge.relation_type)
              : '',
            endArrow: true,
            stroke: selectedEdge ? edgeColor(edge.relation_type) : graphPalette.relation,
            lineWidth: selectedEdge
              ? 2.4
              : visualEdge.lineWidth || 1.1,
            opacity: selectedEdge ? 0.94 : isSoft ? 0.18 : isPreset ? 0.26 : 0.32,
            labelFill: graphPalette.relation,
            labelFontSize: selectedEdge ? 11 : 10,
            labelFontWeight: selectedEdge ? 700 : 500,
          },
        }
      }),
    },
    behaviors: props.interactive ? ['drag-canvas', 'zoom-canvas', 'drag-element', 'hover-activate'] : [],
    ...(isPreset ? {} : {
      layout: props.layoutMode === 'circular'
        ? {
          type: 'circular',
          preventOverlap: true,
          nodeSize: graphDesign.forceNodeSize,
          radius: circularRadius,
        }
        : {
          type: 'force',
          preventOverlap: true,
          nodeSize: graphDesign.forceNodeSize,
          linkDistance: forceLinkDistance,
          nodeStrength: forceNodeStrength,
          edgeStrength: graphDesign.forceEdgeStrength,
        },
    }),
    animation: false,
  })
  graph = localGraph
  await localGraph.render()
  fitGraphView(localGraph)
  if (props.appearance === 'cluster') await localGraph.translateBy([0, graphDesign.clusterViewportOffsetY], false)
  if (version !== renderVersion) {
    localGraph.destroy()
    return
  }
  removeCanvasTabStops()
  if (props.interactive) {
    localGraph.on(NodeEvent.CLICK, (event) => {
      const target = (event as unknown as { target?: { id?: string } }).target
      const id = String(target?.id || '')
      const node = props.nodes.find((item) => item.id === id)
      if (node) selectNode(node)
    })
    localGraph.on(EdgeEvent.CLICK, (event) => {
      const target = (event as unknown as { target?: { id?: string } }).target
      const id = String(target?.id || '')
      const edge = props.edges.find((item) => item.id === id)
      if (edge) emit('edgeClick', edge.relation_id)
    })
  }
}

function nodeColor(type: string) {
  if (type === '算法') return graphPalette.algorithm
  if (type === '模型') return graphPalette.model
  if (type === '应用') return graphPalette.application
  if (type === '章节') return graphPalette.chapter
  return graphPalette.concept
}

function edgeColor(type: string) {
  if (type === '前置关系') return graphPalette.prerequisite
  if (type === '应用关系') return graphPalette.application
  if (type === '相关关系') return graphPalette.chapter
  return graphPalette.relation
}

function relationLabel(type: string) {
  if (type === '前置关系') return '前置'
  if (type === '包含关系') return '包含'
  if (type === '应用关系') return '应用'
  return '相关'
}

function zoomIn() {
  ;(graph as unknown as { zoomBy?: (ratio: number) => void })?.zoomBy?.(1.16)
}

function zoomOut() {
  ;(graph as unknown as { zoomBy?: (ratio: number) => void })?.zoomBy?.(0.86)
}

function fitView() {
  fitGraphView(graph)
}

watch(() => [props.nodes, props.edges, props.highlightedNodeIds, props.layoutMode, props.appearance, props.showEdgeLabels], () => {
  accessibleNodeIndex.value = 0
  void renderGraph()
}, { deep: true })
watch(() => props.selectedNodeId, (nodeId) => {
  const index = props.nodes.findIndex((node) => node.node_id === nodeId)
  if (index >= 0) accessibleNodeIndex.value = index
})
onMounted(() => {
  if (typeof ResizeObserver !== 'undefined' && container.value) {
    resizeObserver = new ResizeObserver(() => {
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = null
        void renderGraph()
      })
    })
    resizeObserver.observe(container.value)
  }
  void renderGraph()
})
onBeforeUnmount(() => {
  renderVersion += 1
  if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
  resizeFrame = null
  resizeObserver?.disconnect()
  resizeObserver = null
  graph?.destroy()
})
defineExpose({ zoomIn, zoomOut, fitView })
</script>

<template>
  <div class="knowledge-graph">
    <div
      ref="container"
      class="knowledge-graph-canvas"
      aria-label="知识图谱画布"
      aria-describedby="knowledge-graph-help"
    />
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
        {{ node.label }}
      </Button>
    </div>
  </div>
</template>
