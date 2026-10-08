<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId } from 'vue'
import { RouterLink } from 'vue-router'
import { IconArrowUpRight, IconGraph } from '@tabler/icons-vue'
import type { GraphEdge, GraphNode } from '../../types'
import { useTheme } from '../../composables/useTheme'
import { createGraphNodeTheme } from '../graph/graphTheme'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'

const props = withDefaults(defineProps<{
  courseId: number
  nodes?: GraphNode[]
  edges?: GraphEdge[]
  nodeCount?: number
  relationCount?: number
  compact?: boolean
}>(), {
  nodes: () => [],
  edges: () => [],
  nodeCount: 0,
  relationCount: 0,
  compact: false,
})

const theme = useTheme()
const arrowMarkerId = `dashboard-graph-arrow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
const isCompact = ref(false)
const compactDiagram = computed(() => props.compact || isCompact.value)
let mobileBreakpointQuery: MediaQueryList | null = null

onMounted(() => {
  const breakpoint = getComputedStyle(document.documentElement)
    .getPropertyValue('--workspace-mobile-breakpoint')
    .trim()

  if (!breakpoint) return

  mobileBreakpointQuery = window.matchMedia(`(max-width: ${breakpoint})`)
  isCompact.value = mobileBreakpointQuery.matches
  mobileBreakpointQuery.addEventListener('change', handleBreakpointChange)
})

onUnmounted(() => {
  mobileBreakpointQuery?.removeEventListener('change', handleBreakpointChange)
})

function handleBreakpointChange(event: MediaQueryListEvent) {
  isCompact.value = event.matches
}

function slotsForNetwork(neighborCount: number, compact: boolean) {
  const center = compact ? { x: 150, y: 105 } : { x: 220, y: 104 }
  const neighbors = compact
    ? [
        { x: 150, y: 30 },
        { x: 245, y: 78 },
        { x: 220, y: 174 },
        { x: 80, y: 174 },
        { x: 55, y: 78 },
      ]
    : [
        { x: 220, y: 28 },
        { x: 370, y: 75 },
        { x: 335, y: 174 },
        { x: 105, y: 174 },
        { x: 70, y: 75 },
      ]

  return [center, ...neighbors.slice(0, neighborCount)]
}

function makeEdgePath(source: { x: number; y: number; width: number; height: number }, target: { x: number; y: number; width: number; height: number }) {
  const isHorizontal = Math.abs(target.x - source.x) >= Math.abs(target.y - source.y)

  if (isHorizontal) {
    const direction = Math.sign(target.x - source.x) || 1
    const startX = source.x + direction * (source.width / 2 + 2)
    const endX = target.x - direction * (target.width / 2 + 7)
    const curveOffset = Math.min(18, Math.abs(endX - startX) * 0.35)

    return [
      'M', startX, source.y,
      'C', startX + direction * curveOffset, source.y,
      endX - direction * curveOffset, target.y,
      endX, target.y,
    ].join(' ')
  }

  const direction = Math.sign(target.y - source.y) || 1
  const startY = source.y + direction * (source.height / 2 + 2)
  const endY = target.y - direction * (target.height / 2 + 7)
  const curveOffset = Math.min(18, Math.abs(endY - startY) * 0.35)

  return [
    'M', source.x, startY,
    'C', source.x, startY + direction * curveOffset,
    target.x, endY - direction * curveOffset,
    target.x, endY,
  ].join(' ')
}

const diagram = computed(() => {
  const nodeById = new Map(props.nodes.map((node) => [node.id, node]))
  const degree = new Map(props.nodes.map((node) => [node.id, 0]))
  const validEdges = props.edges.filter((edge) => nodeById.has(edge.source) && nodeById.has(edge.target))

  for (const edge of validEdges) {
    degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1)
    degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1)
  }

  const orderedNodes = [...props.nodes].sort((left, right) => (
    (degree.get(right.id) ?? 0) - (degree.get(left.id) ?? 0)
    || left.node_id - right.node_id
  ))
  const focusNode = orderedNodes[0]
  if (!focusNode) {
    return {
      points: [],
      lines: [],
      overflow: null,
      viewBox: compactDiagram.value ? '0 0 300 216' : '0 0 440 232',
    }
  }

  const incidentEdges = validEdges
    .filter((edge) => edge.source === focusNode.id || edge.target === focusNode.id)
    .sort((left, right) => left.relation_id - right.relation_id)
  const neighborsById = new Map<string, { node: GraphNode; edge: GraphEdge | null }>()
  for (const edge of incidentEdges) {
    const neighborId = edge.source === focusNode.id ? edge.target : edge.source
    const node = nodeById.get(neighborId)
    if (node && !neighborsById.has(node.id)) neighborsById.set(node.id, { node, edge })
  }

  let neighbors = [...neighborsById.values()]
    .sort((left, right) => (
      (degree.get(right.node.id) ?? 0) - (degree.get(left.node.id) ?? 0)
      || left.node.node_id - right.node.node_id
    ))
    .slice(0, 5)

  if (!neighbors.length) {
    neighbors = orderedNodes.slice(1, 6).map((node) => ({ node, edge: null }))
  }

  const visibleNodes = [focusNode, ...neighbors.map(({ node }) => node)]
  const networkSlots = slotsForNetwork(neighbors.length, compactDiagram.value)
  const points = visibleNodes.map((node, index) => ({
    node,
    ...networkSlots[index],
    isFocus: index === 0,
    height: index === 0 ? 30 : 28,
    theme: createGraphNodeTheme(node.type, theme.isDark.value, {
      active: index === 0,
      central: index === 0,
      soft: true,
    }),
    label: shortenLabel(node.label, 6),
    width: compactDiagram.value
      ? Math.max(68, Math.min(108, measureLabel(shortenLabel(node.label, 6)) + 18))
      : Math.max(68, Math.min(96, measureLabel(shortenLabel(node.label, 6)) + 18)),
  }))
  const pointById = new Map(points.map((point) => [point.node.id, point]))
  const lines = neighbors.flatMap(({ edge }) => {
    if (!edge) return []
    const source = pointById.get(edge.source)
    const target = pointById.get(edge.target)
    if (!source || !target) return []

    return {
      id: edge.id,
      path: makeEdgePath(source, target),
      label: edge.label,
    }
  })
  const focusPoint = points[0]
  const hiddenNodeCount = Math.max(0, Math.max(props.nodeCount, props.nodes.length) - points.length)
  let overflow: { x: number; y: number; path: string; label: string; title: string } | null = null

  if (hiddenNodeCount > 0 && focusPoint) {
    const overflowX = compactDiagram.value ? 150 : 220
    const overflowY = compactDiagram.value ? 204 : 220
    overflow = {
      x: overflowX,
      y: overflowY,
      path: [
        'M', focusPoint.x, focusPoint.y + focusPoint.height / 2,
        'C', focusPoint.x, focusPoint.y + 48,
        overflowX, overflowY - 40,
        overflowX, overflowY - 14,
      ].join(' '),
      label: hiddenNodeCount > 99 ? '99+' : '+' + hiddenNodeCount,
      title: '另有 ' + hiddenNodeCount + ' 个知识点',
    }
  }

  return {
    points,
    lines,
    overflow,
    viewBox: compactDiagram.value ? '0 0 300 216' : '0 0 440 232',
  }
})

const summaryLabel = computed(() => (
  `${props.nodeCount || props.nodes.length} 个知识点 · ${props.relationCount || props.edges.length} 条关系`
))

const diagramAriaLabel = computed(() => {
  const centralNode = diagram.value.points[0]?.node.label
  const neighborLabels = diagram.value.points.slice(1).map((point) => point.node.label).join('，')
  const additionalNodes = diagram.value.overflow ? '，' + diagram.value.overflow.title : ''
  const relationDescription = diagram.value.lines.length
    ? `中心知识点${centralNode}的关联节点：${neighborLabels}`
    : centralNode
      ? `展示知识点${centralNode}及其他课程节点，当前没有可显示的关系`
      : '暂无知识点'

  return '知识图谱预览，' + relationDescription + additionalNodes + '。' + summaryLabel.value
})

function shortenLabel(value: string, maxCharacters: number) {
  const characters = Array.from(value.trim())
  return characters.length > maxCharacters ? `${characters.slice(0, maxCharacters - 1).join('')}…` : value.trim()
}

function measureLabel(value: string) {
  return Array.from(value).reduce((width, character) => (
    width + (character.charCodeAt(0) > 255 ? 11 : 7)
  ), 0)
}
</script>

<template>
  <AppMaterialCard
    role="region"
    aria-labelledby="dashboard-graph-preview-title"
    class="dashboard-graph-preview"
    content-class="dashboard-graph-preview__content"
  >
    <header class="dashboard-graph-preview__header">
      <div class="dashboard-graph-preview__heading">
        <h2
          id="dashboard-graph-preview-title"
          class="dashboard-section-title"
        >
          <IconGraph
            class="dashboard-section-title-icon"
            aria-hidden="true"
          />
          知识图谱预览
        </h2>
      </div>
    </header>

    <svg
      v-if="diagram.points.length"
      class="dashboard-graph-preview__diagram"
      :viewBox="diagram.viewBox"
      role="img"
      :aria-label="diagramAriaLabel"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <marker
          :id="arrowMarkerId"
          markerWidth="5"
          markerHeight="5"
          refX="4"
          refY="2.5"
          viewBox="0 0 5 5"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path
            d="M0 0 5 2.5 0 5Z"
            class="dashboard-graph-preview__arrow"
          />
        </marker>
      </defs>
      <g class="dashboard-graph-preview__edges">
        <path
          v-for="edge in diagram.lines"
          :key="edge.id"
          :d="edge.path"
          class="dashboard-graph-preview__edge"
          :style="{
            stroke: 'var(--kg-graph-edge-stroke)',
            strokeOpacity: 'var(--kg-graph-edge-opacity)',
            strokeWidth: 'var(--kg-graph-edge-width)',
            markerEnd: `url(#${arrowMarkerId})`,
          }"
        >
          <title>{{ edge.label }}</title>
        </path>
      </g>

      <g
        v-for="point in diagram.points"
        :key="point.node.id"
        class="dashboard-graph-preview__point"
        :style="{
          '--graph-node-fill': point.theme.nodeFill,
          '--graph-node-stroke': point.theme.nodeStroke,
          '--graph-node-label': point.theme.labelFill,
        }"
      >
        <title>{{ point.node.label }} · {{ point.node.type }}</title>
        <rect
          :x="point.x - point.width / 2"
          :y="point.y - (point.isFocus ? 15 : 14)"
          :width="point.width"
          :height="point.isFocus ? 30 : 28"
          :rx="point.isFocus ? 15 : 14"
          :class="point.isFocus ? 'dashboard-graph-preview__node dashboard-graph-preview__node--focus' : 'dashboard-graph-preview__node'"
        />
        <text
          :x="point.x"
          :y="point.y + 3.5"
          text-anchor="middle"
          :class="[
            'dashboard-graph-preview__label',
            point.isFocus && 'dashboard-graph-preview__label--focus',
          ]"
        >{{ point.label }}</text>
      </g>

      <g
        v-if="diagram.overflow"
        class="dashboard-graph-preview__overflow"
        aria-hidden="true"
      >
        <title>{{ diagram.overflow.title }}</title>
        <path
          :d="diagram.overflow.path"
          class="dashboard-graph-preview__overflow-edge"
        />
        <circle
          :cx="diagram.overflow.x"
          :cy="diagram.overflow.y"
          r="14"
          class="dashboard-graph-preview__overflow-node"
        />
        <text
          :x="diagram.overflow.x"
          :y="diagram.overflow.y + 3.5"
          text-anchor="middle"
          class="dashboard-graph-preview__overflow-label"
        >{{ diagram.overflow.label }}</text>
      </g>
    </svg>

    <div
      v-else
      class="dashboard-graph-preview__empty"
      role="status"
    >
      <span
        class="dashboard-graph-preview__empty-mark"
        aria-hidden="true"
      >
        <i /><i /><i />
      </span>
      <p>暂无可展示的关联路径预览。</p>
    </div>

    <footer class="dashboard-graph-preview__footer">
      <div
        class="dashboard-graph-preview__legend"
        aria-label="图例"
      >
        <span><i data-tone="focus" />核心节点</span>
        <span><i data-tone="node" />知识点</span>
        <span><i data-tone="relation" />知识关系</span>
      </div>
      <RouterLink :to="`/courses/${courseId}/graph`">
        打开图谱
        <IconArrowUpRight aria-hidden="true" />
      </RouterLink>
    </footer>
  </AppMaterialCard>
</template>
