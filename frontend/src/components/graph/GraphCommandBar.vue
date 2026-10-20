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
        class="graph-layout-switch"
        role="radiogroup"
        aria-label="图谱布局"
      >
        <button
          v-for="option in layoutOptions"
          :key="option.value"
          type="button"
          role="radio"
          class="graph-layout-switch__option"
          :aria-checked="layoutMode === option.value"
          :data-active="layoutMode === option.value || undefined"
          @click="emit('change-layout', option.value)"
        >
          {{ option.label }}
        </button>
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
