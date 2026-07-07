<script setup lang="ts">
import { EdgeEvent, Graph, NodeEvent } from '@antv/g6'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { graphDesign, graphPalette } from '../../design/tokens'
import type { GraphEdge, GraphNode } from '../../types'

const props = defineProps<{
  nodes: GraphNode[]
  edges: GraphEdge[]
  highlightedNodeIds?: number[]
  layoutMode?: 'force' | 'preset'
}>()
const emit = defineEmits<{ nodeClick: [nodeId: number]; edgeClick: [relationId: number] }>()
const container = ref<HTMLDivElement | null>(null)
let graph: Graph | null = null

type VisualGraphNode = GraphNode & {
  x?: number
  y?: number
  color?: string
  size?: [number, number]
  central?: boolean
}

function renderGraph() {
  if (!container.value) return
  graph?.destroy()
  const highlighted = new Set((props.highlightedNodeIds || []).map((id) => `node-${id}`))
  const isPreset = props.layoutMode === 'preset'
  graph = new Graph({
    container: container.value,
    autoFit: 'view',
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
              ? visualNode.size || [graphDesign.demoNodeWidth, graphDesign.demoNodeHeight]
              : node.type === '章节'
                ? graphDesign.forceNodeSize
                : graphDesign.forceNodeSize - 8,
            radius: visualNode.central ? graphDesign.demoCenterNodeRadius : graphDesign.demoNodeRadius,
            fill: highlighted.has(node.id) ? graphPalette.central : visualNode.color || nodeColor(node.type),
            stroke: graphPalette.nodeStroke,
            lineWidth: isPreset ? 3 : 2,
            labelFill: isPreset ? graphPalette.labelOnColor : graphPalette.label,
            labelFontSize: isPreset ? 13 : 12,
            labelFontWeight: visualNode.central ? 800 : 700,
            labelPlacement: 'center',
            labelTextAlign: 'center',
            labelTextBaseline: 'middle',
            labelZIndex: 2,
            shadowColor: graphPalette.nodeShadow,
            shadowBlur: isPreset ? 18 : 0,
            shadowOffsetY: isPreset ? 8 : 0,
          },
        }
      }),
      edges: props.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        data: edge,
        style: {
          labelText: isPreset ? '' : edge.label,
          endArrow: true,
          stroke: edgeColor(edge.relation_type),
          lineWidth: edge.relation_type === '前置关系' ? 2.4 : 1.6,
          opacity: isPreset ? 0.82 : 1,
        },
      })),
    },
    behaviors: ['drag-canvas', 'zoom-canvas', 'drag-element', 'hover-activate'],
    ...(isPreset ? {} : { layout: { type: 'force', preventOverlap: true, nodeSize: graphDesign.forceNodeSize } }),
    animation: false,
  })
  graph.on(NodeEvent.CLICK, (event) => {
    const target = (event as unknown as { target?: { id?: string } }).target
    const id = String(target?.id || '')
    const node = props.nodes.find((item) => item.id === id)
    if (node) emit('nodeClick', node.node_id)
  })
  graph.on(EdgeEvent.CLICK, (event) => {
    const target = (event as unknown as { target?: { id?: string } }).target
    const id = String(target?.id || '')
    const edge = props.edges.find((item) => item.id === id)
    if (edge) emit('edgeClick', edge.relation_id)
  })
  graph.render()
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
  ;(graph as unknown as { fitView?: () => void })?.fitView?.()
}

watch(() => [props.nodes, props.edges, props.highlightedNodeIds, props.layoutMode], renderGraph, { deep: true })
onMounted(renderGraph)
onBeforeUnmount(() => graph?.destroy())
defineExpose({ zoomIn, zoomOut, fitView })
</script>

<template>
  <div ref="container" class="h-[calc(100vh-180px)] min-h-[520px] w-full overflow-hidden rounded-[var(--kg-radius-xl)] border border-[var(--kg-border)] bg-[var(--kg-card)]" />
</template>
