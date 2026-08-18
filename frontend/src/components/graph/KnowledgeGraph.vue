<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { useTheme } from '../../composables/useTheme'
import { graphDesign, graphPalette } from '../../design/tokens'
import type { GraphEdge, GraphNode } from '../../types'
import { EdgeEvent, Graph, NodeEvent } from '../../vendor/g6Runtime'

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
const emit = defineEmits<{ nodeClick: [nodeId: number]; edgeClick: [relationId: number] }>()
const { isDark } = useTheme()
const container = ref<HTMLDivElement | null>(null)
const accessibleNodeRefs = new Map<number, HTMLElement>()
const accessibleNodeIndex = ref(0)
const showZoomHint = ref(false)
let zoomHintTimer: ReturnType<typeof setTimeout> | null = null
let graph: Graph | null = null
let renderVersion = 0
let resizeObserver: ResizeObserver | null = null
let resizeFrame: number | null = null

function onWheel(event: WheelEvent) {
  if (event.ctrlKey || event.metaKey) {
    event.preventDefault()
  } else if (props.interactive) {
    showZoomHint.value = true
    if (zoomHintTimer) clearTimeout(zoomHintTimer)
    zoomHintTimer = setTimeout(() => {
      showZoomHint.value = false
    }, 1500)
  }
}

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
  if (typeof instance.fitView === 'function') instance.fitView({ padding: 50 })
  if (typeof instance.fitCenter === 'function') instance.fitCenter()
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

function getNodeTheme(type: string, isDarkTheme: boolean) {
  if (type === '算法') {
    return {
      accent: isDarkTheme ? '#34d399' : '#059669',
      fill: isDarkTheme ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.12)',
      stroke: isDarkTheme ? '#34d399' : '#10b981',
      glow: 'rgba(52, 211, 153, 0.5)',
    }
  }
  if (type === '模型') {
    return {
      accent: isDarkTheme ? '#a78bfa' : '#7c3aed',
      fill: isDarkTheme ? 'rgba(139, 92, 246, 0.25)' : 'rgba(139, 92, 246, 0.12)',
      stroke: isDarkTheme ? '#a78bfa' : '#8b5cf6',
      glow: 'rgba(167, 139, 250, 0.5)',
    }
  }
  if (type === '应用' || type === '工具') {
    return {
      accent: isDarkTheme ? '#fbbf24' : '#d97706',
      fill: isDarkTheme ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.12)',
      stroke: isDarkTheme ? '#fbbf24' : '#f59e0b',
      glow: 'rgba(251, 191, 36, 0.5)',
    }
  }
  if (type === '章节') {
    return {
      accent: isDarkTheme ? '#fb7185' : '#e11d48',
      fill: isDarkTheme ? 'rgba(244, 63, 94, 0.25)' : 'rgba(244, 63, 94, 0.12)',
      stroke: isDarkTheme ? '#fb7185' : '#f43f5e',
      glow: 'rgba(251, 113, 133, 0.5)',
    }
  }
  return {
    accent: isDarkTheme ? '#60a5fa' : '#2563eb',
    fill: isDarkTheme ? 'rgba(59, 130, 246, 0.25)' : 'rgba(59, 130, 246, 0.12)',
    stroke: isDarkTheme ? '#60a5fa' : '#3b82f6',
    glow: 'rgba(96, 165, 250, 0.5)',
  }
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
  const viewportHeight = container.value.clientHeight || 560
  const viewportScale = Math.min(1, Math.max(0.62, viewportWidth / graphDesign.layoutReferenceWidth))
  const viewportPadding = viewportWidth < graphDesign.compactViewportWidth
    ? graphDesign.compactViewportPadding
    : Math.round(graphDesign.viewportPadding * viewportScale)
  const circularRadius = Math.max(
    graphDesign.minCircularRadius,
    Math.round(graphDesign.circularRadius * viewportScale),
  )
  const localGraph = new Graph({
    container: container.value,
    autoFit: 'view',
    padding: viewportPadding,
    data: {
      nodes: props.nodes.map((node) => {
        const visualNode = node as VisualGraphNode
        const isDarkTheme = isDark.value
        const isHighlighted = highlighted.has(node.id) || highlighted.has(`node-${node.node_id}`)
        const isSelected = selectedGraphNodeId === node.id || selectedGraphNodeId === `node-${node.node_id}`
        const categoryTheme = getNodeTheme(node.type, isDarkTheme)
        const isCentralOrActive = visualNode.central || isHighlighted || isSelected
        const labelText = node.label || '知识点'
        const charLength = [...labelText].length
        const pillWidth = Math.max(90, Math.min(160, charLength * 13 + 34))
        const pillHeight = 34

        return {
          id: node.id,
          type: 'rect',
          data: node,
          style: {
            labelText,
            x: visualNode.x,
            y: visualNode.y,
            size: isPreset
              ? visualNode.size || [graphDesign.presetNodeWidth, graphDesign.presetNodeHeight]
              : [pillWidth, pillHeight],
            radius: isPreset ? (visualNode.central ? graphDesign.presetCenterNodeRadius : graphDesign.presetNodeRadius) : 17,
            fill: isCentralOrActive
              ? (isDarkTheme ? '#ffffff' : '#18181b')
              : (isDarkTheme ? 'rgba(18, 18, 24, 0.94)' : 'rgba(255, 255, 255, 0.98)'),
            stroke: isCentralOrActive
              ? categoryTheme.accent
              : (isSoft && !visualNode.central ? graphPalette.softNodeStroke : categoryTheme.stroke),
            lineWidth: isCentralOrActive ? 2.5 : 1.5,
            labelFill: isCentralOrActive
              ? (isDarkTheme ? '#09090b' : '#ffffff')
              : (isDarkTheme ? '#fafafa' : '#09090b'),
            labelFontSize: 12,
            labelFontWeight: visualNode.central || isCentralOrActive ? 700 : 600,
            labelPlacement: 'center',
            labelOffsetY: 0,
            labelTextAlign: 'center',
            labelTextBaseline: 'middle',
            labelZIndex: 3,
            labelBackgroundFill: 'transparent',
            labelBackgroundRadius: 0,
            labelBackgroundPadding: [0, 0, 0, 0],
            shadowColor: isCentralOrActive ? categoryTheme.glow : (isDarkTheme ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.06)'),
            shadowBlur: isCentralOrActive ? 24 : 6,
            shadowOffsetY: 2,
          },
        }
      }),
      edges: props.edges.map((edge) => {
        const visualEdge = edge as VisualGraphEdge
        const isDarkTheme = isDark.value
        const selectedEdge = Boolean(
          selectedGraphNodeId
          && (edge.source === selectedGraphNodeId || edge.target === selectedGraphNodeId),
        )
        const activeColor = edgeColor(edge.relation_type)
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
            stroke: selectedEdge ? activeColor : (isDarkTheme ? 'rgba(255, 255, 255, 0.20)' : 'rgba(0, 0, 0, 0.14)'),
            lineWidth: selectedEdge
              ? 2.2
              : visualEdge.lineWidth || 1.2,
            opacity: selectedEdge ? 1 : (isDarkTheme ? 0.7 : 0.6),
            labelFill: selectedEdge ? activeColor : (isDarkTheme ? '#94a3b8' : '#64748b'),
            labelFontSize: selectedEdge ? 11 : 10,
            labelFontWeight: selectedEdge ? 700 : 500,
            labelBackgroundFill: isDarkTheme ? 'rgba(18, 18, 22, 0.96)' : 'rgba(255, 255, 255, 0.96)',
            labelBackgroundRadius: 4,
            labelBackgroundPadding: [2, 6, 2, 6],
            labelBackgroundStroke: isDarkTheme ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
            labelBackgroundLineWidth: 1,
          },
        }
      }),
    },
    behaviors: props.interactive ? [
      'drag-canvas',
      'drag-element',
      'hover-activate',
      {
        key: 'zoom-canvas',
        type: 'zoom-canvas',
        enable: (event: unknown) => {
          const e = event as { ctrlKey?: boolean; metaKey?: boolean; scale?: number; type?: string }
          return Boolean(e?.ctrlKey || e?.metaKey || e?.scale || e?.type === 'pinch')
        },
        preventDefault: false,
      },
    ] : [],
    ...(isPreset ? {} : {
      layout: props.layoutMode === 'circular'
        ? {
          type: 'circular',
          preventOverlap: true,
          nodeSize: [120, 40],
          radius: circularRadius,
        }
        : props.layoutMode === 'antv-dagre'
          ? {
            type: 'antv-dagre',
            rankdir: 'TB',
            nodesep: 48,
            ranksep: 72,
            controlPoints: true,
          }
          : props.layoutMode === 'radial'
            ? {
              type: 'radial',
              unitRadius: 160,
              preventOverlap: true,
              nodeSize: [120, 40],
            }
            : {
              type: 'd3-force',
              center: [viewportWidth / 2, viewportHeight / 2],
              link: {
                distance: 140,
                strength: 0.65,
              },
              manyBody: {
                strength: -550,
                distanceMin: 40,
                distanceMax: 650,
              },
              collide: {
                radius: 58,
                strength: 0.95,
                iterations: 4,
              },
              alphaDecay: 0.035,
              velocityDecay: 0.45,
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

function nodeColor(type: string, isDarkTheme = false) {
  const theme = getNodeTheme(type, isDarkTheme)
  return theme.accent
}

function edgeColor(type: string) {
  if (type === '前置关系') return '#3b82f6'
  if (type === '包含关系') return '#8b5cf6'
  if (type === '应用关系') return '#f59e0b'
  return '#10b981'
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

watch(() => [props.nodes, props.edges, props.highlightedNodeIds, props.layoutMode, props.appearance, props.showEdgeLabels, isDark.value], () => {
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
  container.value?.addEventListener('wheel', onWheel, { passive: false })
  void renderGraph()
})
onBeforeUnmount(() => {
  renderVersion += 1
  if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
  resizeFrame = null
  resizeObserver?.disconnect()
  resizeObserver = null
  container.value?.removeEventListener('wheel', onWheel)
  if (zoomHintTimer) {
    clearTimeout(zoomHintTimer)
    zoomHintTimer = null
  }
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
          :style="{ backgroundColor: getNodeTheme(node.type, isDark).accent }"
        />
        <span>{{ node.label }}</span>
      </Button>
    </div>
  </div>
</template>
