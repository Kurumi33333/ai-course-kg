<script setup lang="ts">
import { ref } from 'vue'
import type { GraphEdge, GraphNode } from '../../types'
import { getGraphNodeCategoryColor, getGraphRelationLegend } from './graphTheme'
import KnowledgeGraph from './KnowledgeGraph.vue'
import AppIcon from '../primitives/AppIcon.vue'
import AppIconButton from '../primitives/AppIconButton.vue'

defineProps<{
  nodes: GraphNode[]
  edges: GraphEdge[]
  zoomIn: () => void
  zoomOut: () => void
  fitView: () => void
}>()

const legendOpen = ref(false)
const miniMapOpen = ref(false)

const graphLegend = [
  { label: '概念', color: getGraphNodeCategoryColor('概念') },
  { label: '算法', color: getGraphNodeCategoryColor('算法') },
  { label: '模型', color: getGraphNodeCategoryColor('模型') },
  { label: '应用', color: getGraphNodeCategoryColor('应用') },
  { label: '章节', color: getGraphNodeCategoryColor('章节') },
] as const
const graphRelationLegend = getGraphRelationLegend()
</script>

<template>
  <div
    class="graph-zoom-controls"
    role="toolbar"
    aria-label="画布缩放控制器"
  >
    <AppIconButton
      icon="zoomIn"
      label="放大"
      variant="ghost"
      @click="zoomIn"
    />
    <div class="graph-zoom-divider" />
    <AppIconButton
      icon="zoomOut"
      label="缩小"
      variant="ghost"
      @click="zoomOut"
    />
    <div class="graph-zoom-divider" />
    <AppIconButton
      icon="center"
      label="居中"
      variant="ghost"
      @click="fitView"
    />
  </div>
  <div
    v-if="legendOpen"
    class="graph-legend"
    aria-label="图谱图例"
  >
    <div class="graph-legend-group">
      <strong>节点</strong>
      <span
        v-for="item in graphLegend"
        :key="item.label"
      ><i :style="{ background: item.color }" />{{ item.label }}</span>
    </div>
    <div class="graph-legend-group">
      <strong>关系</strong>
      <span
        v-for="item in graphRelationLegend"
        :key="item.label"
      ><i
        class="graph-legend-line"
        :style="{ borderTopColor: item.color }"
      />{{ item.label }}</span>
    </div>
    <AppIconButton
      icon="chevronDown"
      label="收起图例"
      variant="ghost"
      @click="legendOpen = false"
    />
  </div>
  <AppIconButton
    v-else
    class="graph-legend-toggle"
    icon="list"
    label="展开图例"
    variant="secondary"
    @click="legendOpen = true"
  />
  <div
    v-if="miniMapOpen"
    class="graph-mini-map"
  >
    <div class="graph-mini-map-header">
      <span><AppIcon
        name="relation"
        :size="14"
      /> 缩略图</span>
      <AppIconButton
        icon="x"
        label="隐藏缩略图"
        variant="ghost"
        @click="miniMapOpen = false"
      />
    </div>
    <div
      class="graph-mini-map-visual"
      aria-hidden="true"
      inert
    >
      <KnowledgeGraph
        :nodes="nodes"
        :edges="edges"
        layout-mode="circular"
        appearance="soft"
        :interactive="false"
        :accessible-nodes="false"
        class="graph-mini-map-canvas"
      />
    </div>
  </div>
  <AppIconButton
    v-else
    class="graph-mini-map-toggle"
    icon="relation"
    label="显示缩略图"
    variant="secondary"
    @click="miniMapOpen = true"
  />
</template>
