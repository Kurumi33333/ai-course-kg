<script setup lang="ts">
import { ref } from 'vue'
import type { GraphEdge, GraphNode } from '../../types'
import { getGraphNodeCategoryColor, getGraphRelationLegend } from './graphTheme'
import KnowledgeGraph from './KnowledgeGraph.vue'
import AppIcon from '../primitives/AppIcon.vue'
import AppIconButton from '../primitives/AppIconButton.vue'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'

defineProps<{
  nodes: GraphNode[]
  edges: GraphEdge[]
  zoomIn: () => void
  zoomOut: () => void
  fitView: () => void
}>()

const activePanel = ref<'legend' | 'mini-map' | null>(null)

function updatePanel(panel: 'legend' | 'mini-map', open: boolean) {
  if (open) activePanel.value = panel
  else if (activePanel.value === panel) activePanel.value = null
}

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
  <Popover
    :open="activePanel === 'legend'"
    @update:open="updatePanel('legend', $event)"
  >
    <PopoverTrigger as-child>
      <AppIconButton
        class="graph-legend-toggle"
        icon="list"
        :label="activePanel === 'legend' ? '收起图例' : '展开图例'"
        title="图例"
        variant="secondary"
      />
    </PopoverTrigger>
    <PopoverContent
      class="graph-legend"
      side="top"
      align="start"
      :side-offset="10"
      :collision-padding="12"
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
    </PopoverContent>
  </Popover>
  <Popover
    :open="activePanel === 'mini-map'"
    @update:open="updatePanel('mini-map', $event)"
  >
    <PopoverTrigger as-child>
      <AppIconButton
        class="graph-mini-map-toggle"
        icon="relation"
        :label="activePanel === 'mini-map' ? '隐藏缩略图' : '显示缩略图'"
        title="缩略图"
        variant="secondary"
      />
    </PopoverTrigger>
    <PopoverContent
      class="graph-mini-map"
      side="top"
      align="start"
      :side-offset="10"
      :collision-padding="12"
      aria-label="图谱缩略图"
    >
      <div class="graph-mini-map-header">
        <span><AppIcon
          name="relation"
          :size="14"
        /> 缩略图</span>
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
    </PopoverContent>
  </Popover>
</template>
