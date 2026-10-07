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

function slotsForPath(count: number, compact: boolean) {
  if (compact) {
    if (count <= 1) return [{ x: 150, y: 72 }]
    if (count === 2) return [{ x: 82, y: 72 }, { x: 218, y: 72 }]
    if (count === 3) return [{ x: 82, y: 40 }, { x: 218, y: 40 }, { x: 218, y: 102 }]
    return [{ x: 78, y: 40 }, { x: 222, y: 40 }, { x: 222, y: 102 }, { x: 78, y: 102 }]
  }

  if (count <= 1) return [{ x: 220, y: 54 }]
  if (count === 2) return [{ x: 165, y: 54 }, { x: 275, y: 54 }]
  if (count === 3) return [{ x: 110, y: 54 }, { x: 220, y: 54 }, { x: 330, y: 54 }]
  return [{ x: 55, y: 54 }, { x: 165, y: 54 }, { x: 275, y: 54 }, { x: 385, y: 54 }]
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
  const inDegree = new Map(props.nodes.map((node) => [node.id, 0]))
  const outDegree = new Map(props.nodes.map((node) => [node.id, 0]))
  const outgoing = new Map(props.nodes.map((node) => [node.id, [] as GraphEdge[]]))
  const validEdges = props.edges.filter((edge) => nodeById.has(edge.source) && nodeById.has(edge.target))

  for (const edge of validEdges) {
    degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1)
    degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1)
    outDegree.set(edge.source, (outDegree.get(edge.source) ?? 0) + 1)
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1)
    outgoing.get(edge.source)?.push(edge)
  }

  for (const edges of outgoing.values()) {
    edges.sort((left, right) => (
      (degree.get(right.target) ?? 0) - (degree.get(left.target) ?? 0)
      || left.relation_id - right.relation_id
    ))
  }

  const startNodes = [...props.nodes]
    .sort((left, right) => {
      const leftHasNext = (outDegree.get(left.id) ?? 0) > 0
      const rightHasNext = (outDegree.get(right.id) ?? 0) > 0
      const leftIsRoot = leftHasNext && (inDegree.get(left.id) ?? 0) === 0
      const rightIsRoot = rightHasNext && (inDegree.get(right.id) ?? 0) === 0

      return Number(rightIsRoot) - Number(leftIsRoot)
        || Number(rightHasNext) - Number(leftHasNext)
        || (degree.get(right.id) ?? 0) - (degree.get(left.id) ?? 0)
        || left.node_id - right.node_id
    })
    .slice(0, 96)

  let candidates = startNodes.map((node) => ({ nodes: [node], edges: [] as GraphEdge[] }))
  for (let depth = 1; depth < 4; depth += 1) {
    const expanded = candidates.flatMap((candidate) => {
      const lastNode = candidate.nodes[candidate.nodes.length - 1]
      const nextEdges = (outgoing.get(lastNode.id) ?? [])
        .filter((edge) => !candidate.nodes.some((node) => node.id === edge.target))
        .slice(0, 8)

      return nextEdges.map((edge) => ({
        nodes: [...candidate.nodes, nodeById.get(edge.target)!],
        edges: [...candidate.edges, edge],
      }))
    })

    if (!expanded.length) break

    candidates = expanded
      .sort((left, right) => {
        const leftScore = left.nodes.reduce((sum, node) => sum + (degree.get(node.id) ?? 0), 0)
        const rightScore = right.nodes.reduce((sum, node) => sum + (degree.get(node.id) ?? 0), 0)

        return right.nodes.length - left.nodes.length
          || rightScore - leftScore
          || left.nodes[0].node_id - right.nodes[0].node_id
      })
      .slice(0, 96)
  }

  const bestPath = candidates
    .sort((left, right) => {
      const leftScore = left.nodes.reduce((sum, node) => sum + (degree.get(node.id) ?? 0), 0)
      const rightScore = right.nodes.reduce((sum, node) => sum + (degree.get(node.id) ?? 0), 0)

      return right.nodes.length - left.nodes.length
        || rightScore - leftScore
        || left.nodes[0].node_id - right.nodes[0].node_id
    })[0]

  const pathNodes = bestPath?.nodes ?? []
  const pathSlots = slotsForPath(pathNodes.length, compactDiagram.value)
  const focusIndex = pathNodes.reduce((currentIndex, node, index) => (
    (degree.get(node.id) ?? 0) > (degree.get(pathNodes[currentIndex]?.id ?? '') ?? 0)
      ? index
      : currentIndex
  ), 0)
  const points = pathNodes.map((node, index) => ({
    node,
    ...pathSlots[index],
    isFocus: index === focusIndex,
    height: index === focusIndex ? 30 : 28,
    theme: createGraphNodeTheme(node.type, theme.isDark.value, {
      active: index === focusIndex,
      central: index === focusIndex,
      soft: true,
    }),
    label: shortenLabel(node.label, 6),
    width: compactDiagram.value
      ? Math.max(68, Math.min(108, measureLabel(shortenLabel(node.label, 6)) + 18))
      : Math.max(68, Math.min(96, measureLabel(shortenLabel(node.label, 6)) + 18)),
  }))
  const lines = (bestPath?.edges ?? []).map((edge, index) => {
    const source = points[index]
    const target = points[index + 1]

    return {
      id: edge.id,
      path: makeEdgePath(source, target),
      label: edge.label,
    }
  })
  const focusPoint = points[focusIndex]
  const hiddenNodeCount = Math.max(0, Math.max(props.nodeCount, props.nodes.length) - points.length)
  const lastPoint = points[points.length - 1]
  let overflow: { x: number; y: number; path: string; label: string; title: string } | null = null

  if (hiddenNodeCount > 0 && focusPoint && compactDiagram.value && lastPoint) {
    const overflowX = 150
    const overflowY = 140
    const startY = lastPoint.y + lastPoint.height / 2 + 3

    overflow = {
      x: overflowX,
      y: overflowY,
      path: [
        'M', lastPoint.x, startY,
        'C', lastPoint.x, startY + 12,
        overflowX - 2, overflowY,
        overflowX - 14, overflowY,
      ].join(' '),
      label: hiddenNodeCount > 99 ? '99+' : '+' + hiddenNodeCount,
      title: '另有 ' + hiddenNodeCount + ' 个知识点',
    }
  } else if (hiddenNodeCount > 0 && focusPoint) {
    const overflowX = Math.min(416, Math.max(24, focusPoint.x + (focusPoint.x <= 220 ? 40 : -40)))

    overflow = {
      x: overflowX,
      y: 108,
      path: [
        'M', focusPoint.x, focusPoint.y + 17,
        'C', focusPoint.x, 84,
        focusPoint.x + (focusPoint.x <= 220 ? 18 : -18), 88,
        overflowX, 94,
      ].join(' '),
      label: hiddenNodeCount > 99 ? '99+' : '+' + hiddenNodeCount,
      title: '另有 ' + hiddenNodeCount + ' 个知识点',
    }
  }

  return {
    points,
    lines,
    overflow,
    viewBox: compactDiagram.value ? '0 0 300 158' : '0 0 440 136',
  }
})

const summaryLabel = computed(() => (
  `${props.nodeCount || props.nodes.length} 个知识点 · ${props.relationCount || props.edges.length} 条关系`
))

const diagramAriaLabel = computed(() => {
  const pathLabel = diagram.value.points.map((point) => point.node.label).join('，')
  const additionalNodes = diagram.value.overflow ? '，' + diagram.value.overflow.title : ''
  const pathDescription = pathLabel ? '学习路径：' + pathLabel : '暂无知识点'

  return '知识图谱预览，' + pathDescription + additionalNodes + '。' + summaryLabel.value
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
      <RouterLink :to="`/courses/${courseId}/graph`">
        打开图谱
        <IconArrowUpRight aria-hidden="true" />
      </RouterLink>
    </footer>
  </AppMaterialCard>
</template>
