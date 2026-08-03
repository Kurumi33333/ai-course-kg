<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { graphDesign, graphPalette } from '../../design/tokens'
import type { GraphEdge, GraphNode } from '../../types'
import { EdgeEvent, Graph, NodeEvent } from '../../vendor/g6Runtime'

const props = defineProps<{
  nodes: GraphNode[]
  edges: GraphEdge[]
  highlightedNodeIds?: number[]
  layoutMode?: 'circular' | 'force' | 'preset'
  appearance?: 'default' | 'soft' | 'cluster'
}>()
const emit = defineEmits<{ nodeClick: [nodeId: number]; edgeClick: [relationId: number] }>()
const container = ref<HTMLDivElement | null>(null)
let graph: Graph | null = null
let renderVersion = 0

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

async function renderGraph() {
  const version = ++renderVersion
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  if (!container.value || !container.value.isConnected || version !== renderVersion) return
  graph?.destroy()
  const highlighted = new Set((props.highlightedNodeIds || []).map((id) => `node-${id}`))
  const isPreset = props.layoutMode === 'preset'
  const isSoft = props.appearance === 'soft' || props.appearance === 'cluster'
  const localGraph = new Graph({
    container: container.value,
    autoFit: 'view',
    padding: graphDesign.viewportPadding,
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
            labelFontSize: isPreset ? 13 : 12,
            labelFontWeight: visualNode.central ? 800 : 700,
            labelPlacement: isPreset ? 'center' : 'bottom',
            labelOffsetY: isPreset ? 0 : graphDesign.nodeLabelOffset,
            labelTextAlign: 'center',
            labelTextBaseline: 'middle',
            labelZIndex: 2,
            shadowColor: graphPalette.nodeShadow,
            shadowBlur: isPreset && (!isSoft || visualNode.central) ? 18 : 0,
            shadowOffsetY: isPreset && (!isSoft || visualNode.central) ? 8 : 0,
          },
        }
      }),
      edges: props.edges.map((edge) => {
        const visualEdge = edge as VisualGraphEdge
        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: 'line',
          data: edge,
          style: {
            labelText: '',
            endArrow: true,
            stroke: edgeColor(edge.relation_type),
            lineWidth: visualEdge.lineWidth || (edge.relation_type === '前置关系' ? 2.4 : 1.6),
            opacity: isPreset ? 0.82 : 1,
          },
        }
      }),
    },
    behaviors: ['drag-canvas', 'zoom-canvas', 'drag-element', 'hover-activate'],
    ...(isPreset ? {} : {
      layout: props.layoutMode === 'circular'
        ? {
          type: 'circular',
          preventOverlap: true,
          nodeSize: graphDesign.forceNodeSize,
          radius: graphDesign.circularRadius,
        }
        : {
          type: 'force',
          preventOverlap: true,
          nodeSize: graphDesign.forceNodeSize,
          linkDistance: graphDesign.forceLinkDistance,
          nodeStrength: graphDesign.forceNodeStrength,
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
  localGraph.on(NodeEvent.CLICK, (event) => {
    const target = (event as unknown as { target?: { id?: string } }).target
    const id = String(target?.id || '')
    const node = props.nodes.find((item) => item.id === id)
    if (node) emit('nodeClick', node.node_id)
  })
  localGraph.on(EdgeEvent.CLICK, (event) => {
    const target = (event as unknown as { target?: { id?: string } }).target
    const id = String(target?.id || '')
    const edge = props.edges.find((item) => item.id === id)
    if (edge) emit('edgeClick', edge.relation_id)
  })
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

function zoomIn() {
  ;(graph as unknown as { zoomBy?: (ratio: number) => void })?.zoomBy?.(1.16)
}

function zoomOut() {
  ;(graph as unknown as { zoomBy?: (ratio: number) => void })?.zoomBy?.(0.86)
}

function fitView() {
  fitGraphView(graph)
}

watch(() => [props.nodes, props.edges, props.highlightedNodeIds, props.layoutMode, props.appearance], renderGraph, { deep: true })
onMounted(renderGraph)
onBeforeUnmount(() => { renderVersion += 1; graph?.destroy() })
defineExpose({ zoomIn, zoomOut, fitView })
</script>

<template>
  <div
    ref="container"
    class="knowledge-graph-canvas"
  />
</template>
