<script setup lang="ts">
import { computed } from 'vue'
import { Checkbox } from '../ui/checkbox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '../ui/input-group'
import AppIcon from '../primitives/AppIcon.vue'
import AppIconButton from '../primitives/AppIconButton.vue'
import AppSelectControl from '../primitives/AppSelectControl.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
import { getGraphNodeCategoryColor } from './graphTheme'
import type { GraphLayoutMode, GraphSelectOption } from './graphTypes'

const props = defineProps<{
  courseOptions: readonly GraphSelectOption[]
  courseValue: string
  courseName?: string
  query: string
  highlightedCount: number
  nodeTypeCounts: Readonly<Record<string, number>>
  totalNodeCount: number
  visibleNodeCount: number
  layoutMode: GraphLayoutMode
  layoutOptions: readonly GraphSelectOption[]
  nodeTypes: readonly string[]
  selectedTypes: readonly string[]
  loading: boolean
  showEdgeLabels: boolean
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
  'update:query': [value: string]
  'change-course': [value: unknown]
  'change-layout': [value: unknown]
  'toggle-type': [type: string]
  'toggle-all-types': []
  reload: []
  fullscreen: []
  'toggle-edge-labels': []
}>()

function updateQuery(value: string | number) {
  emit('update:query', String(value))
}

function typeColor(type: string) {
  return getGraphNodeCategoryColor(type)
}
</script>

<template>
  <aside
    class="graph-command-bar"
    aria-label="图谱控制台"
  >
    <div
      v-smooth-corner
      class="graph-course-select"
    >
      <AppIcon name="book" />
      <span>
        <small>当前课程</small>
        <AppSelectControl
          :model-value="courseValue"
          aria-label="当前课程"
          :options="courseOptions"
          :placeholder="courseName || '选择课程'"
          @update:model-value="emit('change-course', $event)"
        />
      </span>
    </div>
    <InputGroup class="graph-search">
      <InputGroupAddon>
        <AppIcon name="search" />
      </InputGroupAddon>
      <InputGroupInput
        :model-value="query"
        placeholder="搜索知识点、关键概念..."
        aria-label="搜索图谱节点"
        @update:model-value="updateQuery"
      />
      <InputGroupAddon
        v-if="query"
        align="inline-end"
      >
        <small>{{ highlightedCount }} 项</small>
      </InputGroupAddon>
    </InputGroup>
    <div
      class="graph-command-bar__view"
      role="group"
      aria-label="视图设置"
    >
      <div class="graph-layout-select">
        <span class="graph-control-label">画布布局</span>
        <AppSelectControl
          :model-value="layoutMode"
          aria-label="图谱布局"
          :options="layoutOptions"
          placeholder="力导向拓扑"
          @update:model-value="emit('change-layout', $event)"
        />
      </div>
      <fieldset class="graph-type-filters">
        <legend>
          <span>节点类型</span>
          <small>{{ selectedTypes.length }} / {{ nodeTypes.length }}</small>
        </legend>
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
          <i
            class="graph-type-swatch"
            :style="{ backgroundColor: typeColor(type) }"
            aria-hidden="true"
          />
          <Checkbox
            :model-value="selectedTypes.includes(type)"
            :aria-label="`筛选${type}节点`"
            @update:model-value="emit('toggle-type', type)"
          />
          <span class="graph-filter-option__name">{{ type }}</span>
          <small>{{ nodeTypeCounts[type] ?? 0 }}</small>
        </label>
        <p
          class="graph-filter-summary"
          aria-live="polite"
        >
          <span>{{ filterSummary }}</span>
          <strong>{{ visibleNodeCount }} / {{ totalNodeCount }}</strong>
          <span>个节点</span>
        </p>
      </fieldset>
    </div>
    <div
      class="graph-command-bar__actions"
      role="group"
      aria-label="画布操作"
    >
      <AppIconButton
        icon="refresh"
        label="刷新图谱"
        :disabled="loading"
        @click="emit('reload')"
      />
      <AppIconButton
        icon="fullscreen"
        label="全屏查看"
        @click="emit('fullscreen')"
      />
      <AppIconButton
        icon="relation"
        :label="showEdgeLabels ? '隐藏关系文字' : '显示关系文字'"
        :variant="showEdgeLabels ? 'primary-outline' : 'secondary'"
        :aria-pressed="showEdgeLabels"
        @click="emit('toggle-edge-labels')"
      />
    </div>
    <p class="graph-control-help sr-only">
      拖动画布探索关联，点击知识点查看详情。
    </p>
  </aside>
</template>
