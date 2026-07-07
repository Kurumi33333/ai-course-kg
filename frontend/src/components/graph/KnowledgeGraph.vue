<script setup lang="ts">
import { EdgeEvent, Graph, NodeEvent } from '@antv/g6'
import { onBeforeUnmount, ref, watch } from 'vue'
import type { GraphEdge, GraphNode } from '../../types'

const props = defineProps<{
  nodes: GraphNode[]
  edges: GraphEdge[]
  highlightedNodeIds?: number[]
}>()
const emit = defineEmits<{ nodeClick: [nodeId: number]; edgeClick: [relationId: number] }>()
const container = ref<HTMLDivElement | null>(null)
let graph: Graph | null = null

function renderGraph() {
  if (!container.value) return
  graph?.destroy()
  const highlighted = new Set((props.highlightedNodeIds || []).map((id) => `node-${id}`))
  graph = new Graph({
    container: container.value,
    autoFit: 'view',
    data: {
      nodes: props.nodes.map((node) => ({
        id: node.id,
        data: node,
        style: {
          labelText: node.label,
          size: node.type === '章节' ? 42 : 34,
          fill: highlighted.has(node.id) ? '#0A84FF' : nodeColor(node.type),
          stroke: '#ffffff',
          lineWidth: 2,
          labelFill: '#1F1F26',
          labelFontSize: 12,
        },
      })),
      edges: props.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        data: edge,
        style: { labelText: edge.label, endArrow: true, stroke: edgeColor(edge.relation_type), lineWidth: edge.relation_type === '前置关系' ? 2.4 : 1.4 },
      })),
    },
    behaviors: ['drag-canvas', 'zoom-canvas', 'drag-element', 'hover-activate'],
    layout: { type: 'force', preventOverlap: true, nodeSize: 42 },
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
  if (type === '算法') return '#0A84FF'
  if (type === '模型') return '#FF9500'
  if (type === '应用') return '#34C759'
  if (type === '章节') return '#CBD5E1'
  return '#93C5FD'
}

function edgeColor(type: string) {
  if (type === '前置关系') return '#0A84FF'
  if (type === '应用关系') return '#34C759'
  if (type === '相关关系') return '#94A3B8'
  return '#64748B'
}

watch(() => [props.nodes, props.edges, props.highlightedNodeIds], renderGraph, { deep: true, immediate: true })
onBeforeUnmount(() => graph?.destroy())
</script>

<template>
  <div ref="container" class="h-[calc(100vh-180px)] min-h-[520px] w-full overflow-hidden rounded-[var(--kg-radius-xl)] border border-[var(--kg-border)] bg-white" />
</template>
