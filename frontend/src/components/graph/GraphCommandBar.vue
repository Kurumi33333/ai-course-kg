<script setup lang="ts">
import AppIcon from '../primitives/AppIcon.vue'
import AppIconButton from '../primitives/AppIconButton.vue'
import AppSelectControl from '../primitives/AppSelectControl.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
import type { GraphLayoutMode, GraphSelectOption } from './graphTypes'

defineProps<{
  courseOptions: readonly GraphSelectOption[]
  courseValue: string
  courseName?: string
  hasGraphData: boolean
  layoutMode: GraphLayoutMode
  layoutOptions: readonly GraphSelectOption[]
}>()

const emit = defineEmits<{
  'change-course': [value: unknown]
  'change-layout': [value: unknown]
  reload: []
  fullscreen: []
}>()
</script>

<template>
  <aside
    class="graph-command-bar"
    :data-has-graph-data="hasGraphData"
    aria-label="图谱控制台"
  >
    <div class="graph-command-bar__controls">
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
      <div
        v-if="hasGraphData"
        class="graph-layout-select"
      >
        <span class="graph-control-label">画布布局</span>
        <AppSelectControl
          :model-value="layoutMode"
          aria-label="图谱布局"
          :options="layoutOptions"
          placeholder="力导向拓扑"
          @update:model-value="emit('change-layout', $event)"
        />
      </div>
    </div>
    <div
      class="graph-command-bar__actions"
      role="group"
      aria-label="画布操作"
    >
      <AppIconButton
        icon="refresh"
        label="刷新图谱"
        @click="emit('reload')"
      />
      <AppIconButton
        v-if="hasGraphData"
        icon="fullscreen"
        label="全屏查看"
        @click="emit('fullscreen')"
      />
    </div>
    <p class="graph-control-help sr-only">
      拖动画布探索关联，悬停连线查看关系类型，点击知识点查看详情。
    </p>
  </aside>
</template>
