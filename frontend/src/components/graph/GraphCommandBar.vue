<script setup lang="ts">
import { Button } from '../ui/button'
import { Checkbox } from '../ui/checkbox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '../ui/input-group'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import AppIcon from '../primitives/AppIcon.vue'
import AppIconButton from '../primitives/AppIconButton.vue'
import AppSelectControl from '../primitives/AppSelectControl.vue'
import type { GraphLayoutMode, GraphSelectOption } from './graphTypes'

defineProps<{
  courseOptions: readonly GraphSelectOption[]
  courseValue: string
  courseName?: string
  query: string
  highlightedCount: number
  layoutMode: GraphLayoutMode
  layoutOptions: readonly GraphSelectOption[]
  filterOpen: boolean
  filterLabel: string
  nodeTypes: readonly string[]
  selectedTypes: readonly string[]
  loading: boolean
  showEdgeLabels: boolean
}>()

const emit = defineEmits<{
  'update:query': [value: string]
  'update:filter-open': [value: boolean]
  'change-course': [value: unknown]
  'change-layout': [value: unknown]
  'toggle-type': [type: string]
  reload: []
  fullscreen: []
  'toggle-edge-labels': []
}>()

function updateQuery(value: string | number) {
  emit('update:query', String(value))
}

function updateFilterOpen(value: boolean) {
  emit('update:filter-open', value)
}
</script>

<template>
  <div class="graph-command-bar">
    <div class="graph-course-select">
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
    <div class="graph-layout-select">
      <AppSelectControl
        :model-value="layoutMode"
        aria-label="图谱布局"
        :options="layoutOptions"
        placeholder="力导向拓扑"
        @update:model-value="emit('change-layout', $event)"
      />
    </div>
    <Popover
      :open="filterOpen"
      @update:open="updateFilterOpen"
    >
      <PopoverTrigger as-child>
        <Button
          variant="secondary"
          :aria-expanded="filterOpen"
        >
          <AppIcon name="filter" />
          {{ filterLabel }}
        </Button>
      </PopoverTrigger>
      <PopoverContent class="graph-filter-popover w-[var(--kg-popover-width)]">
        <strong>知识点类型</strong>
        <div
          v-for="type in nodeTypes"
          :key="type"
          class="graph-filter-option"
        >
          <Checkbox
            :id="`graph-type-${type}`"
            :model-value="selectedTypes.includes(type)"
            :aria-label="`筛选${type}节点`"
            @update:model-value="emit('toggle-type', type)"
          />
          <label :for="`graph-type-${type}`">{{ type }}</label>
        </div>
      </PopoverContent>
    </Popover>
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
</template>
