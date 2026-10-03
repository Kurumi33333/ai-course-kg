<script setup lang="ts">
import { InputGroup, InputGroupAddon, InputGroupInput } from '../ui/input-group'
import AppIcon from '../primitives/AppIcon.vue'
import AppIconButton from '../primitives/AppIconButton.vue'
import AppSelectControl from '../primitives/AppSelectControl.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
import type { GraphLayoutMode, GraphSelectOption } from './graphTypes'

defineProps<{
  courseOptions: readonly GraphSelectOption[]
  courseValue: string
  courseName?: string
  query: string
  highlightedCount: number
  layoutMode: GraphLayoutMode
  layoutOptions: readonly GraphSelectOption[]
  loading: boolean
  showEdgeLabels: boolean
}>()

const emit = defineEmits<{
  'update:query': [value: string]
  'change-course': [value: unknown]
  'change-layout': [value: unknown]
  reload: []
  fullscreen: []
  'toggle-edge-labels': []
}>()

function updateQuery(value: string | number) {
  emit('update:query', String(value))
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
      <span class="graph-control-label">画布布局</span>
      <AppSelectControl
        :model-value="layoutMode"
        aria-label="图谱布局"
        :options="layoutOptions"
        placeholder="力导向拓扑"
        @update:model-value="emit('change-layout', $event)"
      />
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
