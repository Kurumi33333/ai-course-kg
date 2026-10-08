<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import KnowledgeGraph from './KnowledgeGraph.vue'
import GraphCanvasControls from './GraphCanvasControls.vue'
import type { GraphEdge, GraphNode } from '../../types'
import type { GraphNodeDetail, GraphLayoutMode } from './graphTypes'
import { getGraphNodeCategoryColor } from './graphTheme'
import AppActionLink from '../primitives/AppActionLink.vue'
import AppTextLink from '../primitives/AppTextLink.vue'
import AppIconButton from '../primitives/AppIconButton.vue'
import EmptyState from '../primitives/EmptyState.vue'
import ErrorState from '../primitives/ErrorState.vue'
import { Checkbox } from '../ui/checkbox'
import { Spinner } from '../ui/spinner'

const props = defineProps<{
  courseId: number
  nodes: GraphNode[]
  edges: GraphEdge[]
  nodeTypeCounts: Readonly<Record<string, number>>
  totalNodeCount: number
  visibleNodeCount: number
  nodeTypes: readonly string[]
  selectedTypes: readonly string[]
  hasGraphData: boolean
  layoutMode: GraphLayoutMode
  selectedNode: GraphNode | null
  selectedNodeDetail: GraphNodeDetail | null
  detailOpen: boolean
  detailLoading: boolean
  detailError: string
}>()

const allTypesSelected = computed(() => (
  props.nodeTypes.length > 0 && props.nodeTypes.every((type) => props.selectedTypes.includes(type))
))
const filterSummary = computed(() => {
  if (allTypesSelected.value) return '显示全部类型'
  if (!props.selectedTypes.length) return '未选类型 · 画布为空'
  return `只显示 ${props.selectedTypes.join('、')}`
})

const emit = defineEmits<{
  'node-click': [nodeId: number]
  'canvas-click': []
  'update:detail-open': [open: boolean]
  'toggle-type': [type: string]
  'toggle-all-types': []
}>()

function closeInspectorOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || !props.detailOpen) return
  event.preventDefault()
  emit('update:detail-open', false)
}

watch(() => props.detailOpen, (open, _, onCleanup) => {
  if (!open) return
  window.addEventListener('keydown', closeInspectorOnEscape)
  onCleanup(() => window.removeEventListener('keydown', closeInspectorOnEscape))
})

const graphRef = ref<InstanceType<typeof KnowledgeGraph> | null>(null)
const graphScrollRef = ref<HTMLDivElement | null>(null)
let initialMobileCenterApplied = false

const relatedNodes = computed(() => {
  const current = props.selectedNodeDetail?.id ?? props.selectedNode?.node_id
  const detail = props.selectedNodeDetail
  const detailRelations = detail
    ? [detail.related, detail.prerequisites, detail.successors, detail.applications, detail.contains, detail.contained_by]
      .flatMap((items) => items ?? [])
    : []
  const unique = new Map<number, { id: number; name: string; type: string }>()

  for (const node of detailRelations) {
    if (node.id !== current && !unique.has(node.id)) unique.set(node.id, node)
  }

  if (unique.size === 0 && props.selectedNode) {
    const selected = props.selectedNode
    for (const edge of props.edges) {
      const source = String(edge.source)
      const target = String(edge.target)
      const selectedIds = new Set([selected.id, String(selected.node_id)])
      const relatedId = selectedIds.has(source) ? target : selectedIds.has(target) ? source : null
      if (!relatedId) continue
      const related = props.nodes.find((node) => node.id === relatedId || String(node.node_id) === relatedId)
      if (related && related.node_id !== selected.node_id && !unique.has(related.node_id)) {
        unique.set(related.node_id, {
          id: related.node_id,
          name: related.label,
          type: related.type,
        })
      }
    }
  }

  return [...unique.values()]
})

function nodeCategoryColor(type?: string) {
  return getGraphNodeCategoryColor(type || '概念')
}

function handleCanvasClick() {
  emit('canvas-click')
}

function fitView() {
  graphRef.value?.fitView()
}

function zoomIn() {
  graphRef.value?.zoomIn()
}

function zoomOut() {
  graphRef.value?.zoomOut()
}

function focusNode(nodeId: number) {
  graphRef.value?.focusNode(nodeId)
}

function centerInitialMobileCanvas() {
  if (
    initialMobileCenterApplied
    || !props.hasGraphData
    || !window.matchMedia('(max-width: 700px)').matches
  ) return

  requestAnimationFrame(() => {
    const canvas = graphScrollRef.value
    if (!canvas || initialMobileCenterApplied) return
    canvas.scrollLeft = Math.max(0, (canvas.scrollWidth - canvas.clientWidth) / 2)
    initialMobileCenterApplied = true
  })
}

onMounted(centerInitialMobileCanvas)
watch(() => props.hasGraphData, (ready) => {
  if (ready) void nextTick(centerInitialMobileCanvas)
})

defineExpose({ fitView, focusNode })
</script>

<template>
  <div
    class="graph-workspace-body"
    :data-panel="!hasGraphData ? 'empty' : detailOpen && selectedNode ? 'inspector' : 'filters'"
  >
    <aside
      v-if="hasGraphData"
      class="graph-type-sidebar"
      :class="{ 'graph-node-inspector': detailOpen && selectedNode }"
      :aria-label="detailOpen && selectedNode ? '知识点详情与筛选' : '节点类型筛选'"
    >
      <section
        v-if="detailOpen && selectedNode"
        class="graph-inspector-section"
        aria-label="选中知识点"
      >
        <header class="graph-inspector-header">
          <div class="graph-inspector-meta">
            <span
              class="graph-category-badge"
              :style="{
                backgroundColor: `${nodeCategoryColor(selectedNodeDetail?.type || selectedNode.type)}18`,
                color: nodeCategoryColor(selectedNodeDetail?.type || selectedNode.type),
                borderColor: `${nodeCategoryColor(selectedNodeDetail?.type || selectedNode.type)}36`,
              }"
            >
              <i
                class="graph-badge-dot"
                :style="{ backgroundColor: nodeCategoryColor(selectedNodeDetail?.type || selectedNode.type) }"
              />
              {{ selectedNodeDetail?.type || selectedNode.type || '知识点' }}
            </span>
            <h2 class="graph-inspector-title">
              {{ selectedNodeDetail?.name || selectedNode.label }}
            </h2>
            <span
              v-if="selectedNodeDetail?.chapter || selectedNode.chapter"
              class="graph-focus-chapter"
            >
              {{ selectedNodeDetail?.chapter || selectedNode.chapter }}
            </span>
          </div>
          <AppIconButton
            class="graph-inspector-close"
            icon="x"
            label="关闭知识点详情"
            variant="ghost"
            @click="emit('update:detail-open', false)"
          />
        </header>

        <div
          class="graph-inspector-content"
          aria-live="polite"
          :aria-busy="detailLoading"
        >
          <p
            v-if="detailLoading"
            class="graph-detail-loading"
          >
            <Spinner />正在加载知识点…
          </p>
          <ErrorState
            v-else-if="detailError"
            :message="detailError"
          />
          <p
            v-else
            class="graph-inspector-description"
          >
            {{ selectedNodeDetail?.description || '暂无知识点描述。' }}
          </p>

          <section
            v-if="!detailLoading && !detailError && relatedNodes.length"
            class="graph-inspector-related"
            aria-label="关联知识点"
          >
            <h3>关联知识点</h3>
            <ul>
              <li
                v-for="node in relatedNodes"
                :key="node.id"
                class="graph-related-chip"
              >
                <i
                  class="graph-badge-dot"
                  :style="{ backgroundColor: nodeCategoryColor(node.type) }"
                  aria-hidden="true"
                />
                {{ node.name }}
              </li>
            </ul>
          </section>
        </div>

        <footer class="graph-inspector-footer">
          <AppTextLink
            :to="`/nodes/${selectedNode.node_id}`"
            label="查看完整知识点"
            class="graph-inspector-full-link"
          >
            查看完整知识点
          </AppTextLink>
        </footer>
      </section>

      <fieldset class="graph-type-filters">
        <legend>
          <span>节点类型</span>
          <small>{{ selectedTypes.length }} / {{ nodeTypes.length }}</small>
        </legend>
        <div class="graph-type-filters__options">
          <label
            class="graph-filter-option graph-filter-option--all"
            :data-active="allTypesSelected || undefined"
          >
            <Checkbox
              :model-value="allTypesSelected ? true : selectedTypes.length ? 'indeterminate' : false"
              :aria-checked="allTypesSelected ? 'true' : selectedTypes.length ? 'mixed' : 'false'"
              aria-label="筛选全部节点类型"
              @update:model-value="emit('toggle-all-types')"
            />
            <span class="graph-filter-option__name">全部</span>
            <small>{{ totalNodeCount }}</small>
          </label>
          <label
            v-for="type in nodeTypes"
            :key="type"
            class="graph-filter-option"
            :data-active="selectedTypes.includes(type) || undefined"
          >
            <Checkbox
              :model-value="selectedTypes.includes(type)"
              :aria-label="`筛选${type}节点`"
              @update:model-value="emit('toggle-type', type)"
            />
            <i
              class="graph-type-swatch"
              :style="{ backgroundColor: nodeCategoryColor(type) }"
              aria-hidden="true"
            />
            <span class="graph-filter-option__name">{{ type }}</span>
            <small>{{ nodeTypeCounts[type] ?? 0 }}</small>
          </label>
        </div>
        <p
          class="graph-filter-summary"
          aria-live="polite"
        >
          <span>{{ filterSummary }}</span>
          <strong>{{ visibleNodeCount }} / {{ totalNodeCount }}</strong>
          <span>个节点</span>
        </p>
      </fieldset>
    </aside>
    <div class="graph-canvas-shell">
      <p
        v-if="hasGraphData"
        class="graph-mobile-pan-hint"
      >
        <span class="graph-mobile-pan-hint__desktop">悬停连线查看关系类型</span>
        <span class="graph-mobile-pan-hint__mobile">点选节点查看相邻关系 · 横向滑动画布</span>
      </p>
      <EmptyState
        v-if="!hasGraphData"
        icon="relation"
        title="暂无正式图谱"
        description="先完成候选知识审核，正式知识点和关系会显示在这里。"
        class="graph-empty-state"
      >
        <AppActionLink
          :to="`/courses/${courseId}/extraction`"
          label="前往抽取审核"
          icon="extraction"
        >
          前往抽取审核
        </AppActionLink>
      </EmptyState>
      <div
        v-else-if="!nodes.length"
        class="graph-filter-empty-state"
        role="status"
      >
        <strong>当前筛选没有匹配的知识点</strong>
        <p>调整节点类型筛选，图谱会显示匹配的知识点和关系。</p>
      </div>
      <div
        v-else
        ref="graphScrollRef"
        class="graph-canvas-scroll"
      >
        <KnowledgeGraph
          ref="graphRef"
          :nodes="nodes"
          :edges="edges"
          :layout-mode="layoutMode"
          :selected-node-id="selectedNode?.node_id"
          class="graph-main-canvas"
          @node-click="emit('node-click', $event)"
          @canvas-click="handleCanvasClick"
        />
      </div>
      <GraphCanvasControls
        v-if="hasGraphData && nodes.length"
        :nodes="nodes"
        :edges="edges"
        :zoom-in="zoomIn"
        :zoom-out="zoomOut"
        :fit-view="fitView"
      />
    </div>
  </div>
</template>
