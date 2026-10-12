<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpRight, GitGraph } from '@/components/icons/lucide-motion-adapter'
import type { GraphEdge, GraphNode } from '../../types'
import { createDashboardGraphPreview } from './graphPreviewLayout'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { courseRoutes } from '@/lib/routes'
import ThreadsBackground from '../motion/ThreadsBackground.vue'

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

const arrowMarkerId = `dashboard-graph-arrow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
const isCompact = ref(false)
const compactDiagram = computed(() => props.compact || isCompact.value)

onMounted(() => {
  syncViewportMode()
  window.addEventListener('resize', syncViewportMode, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('resize', syncViewportMode)
})

function syncViewportMode() {
  isCompact.value = getComputedStyle(document.documentElement)
    .getPropertyValue('--kg-viewport-is-mobile')
    .trim() === '1'
}

const diagram = computed(() => createDashboardGraphPreview({
  nodes: props.nodes,
  edges: props.edges,
  nodeCount: props.nodeCount,
  compact: compactDiagram.value,
}))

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
</script>

<template>
  <AppMaterialCard
    role="region"
    aria-labelledby="dashboard-graph-preview-title"
    class="dashboard-graph-preview"
    content-class="dashboard-graph-preview__content"
  >
    <ThreadsBackground class="dashboard-graph-preview__threads" />
    <header class="dashboard-graph-preview__header">
      <div class="dashboard-graph-preview__heading">
        <h2
          id="dashboard-graph-preview-title"
          class="dashboard-section-title"
        >
          <GitGraph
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
      <RouterLink :to="courseRoutes.graph(courseId)">
        打开图谱
        <ArrowUpRight aria-hidden="true" />
      </RouterLink>
    </footer>
  </AppMaterialCard>
</template>
