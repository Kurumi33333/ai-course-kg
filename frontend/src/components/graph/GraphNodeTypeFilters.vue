<script setup lang="ts">
import { computed } from 'vue'
import { getGraphNodeCategoryColor } from '../../design/graphTheme'

const props = defineProps<{
  nodeTypes: readonly string[]
  selectedTypes: readonly string[]
  nodeTypeCounts: Readonly<Record<string, number>>
  totalNodeCount: number
  visibleNodeCount: number
}>()

const emit = defineEmits<{
  'toggle-type': [type: string]
  'toggle-all-types': []
}>()

const allTypesSelected = computed(() => (
  props.nodeTypes.length > 0 && props.nodeTypes.every((type) => props.selectedTypes.includes(type))
))

const filterSummary = computed(() => {
  if (allTypesSelected.value) return '显示全部类型'
  if (!props.selectedTypes.length) return '未选类型 · 画布为空'
  return `只显示 ${props.selectedTypes.join('、')}`
})
</script>

<template>
  <fieldset class="graph-type-filters">
    <legend class="sr-only">
      节点类型 {{ props.selectedTypes.length }} / {{ props.nodeTypes.length }}
    </legend>
    <div class="graph-type-filters__options">
      <button
        type="button"
        class="graph-filter-option graph-filter-option--all"
        :data-active="allTypesSelected || undefined"
        :aria-pressed="allTypesSelected"
        aria-label="筛选全部节点类型"
        @click="emit('toggle-all-types')"
      >
        <span class="graph-filter-option__name">全部</span>
        <small>{{ props.totalNodeCount }}</small>
      </button>
      <button
        v-for="type in props.nodeTypes"
        :key="type"
        type="button"
        class="graph-filter-option"
        :data-active="props.selectedTypes.includes(type) || undefined"
        :aria-pressed="props.selectedTypes.includes(type)"
        :aria-label="`筛选${type}节点`"
        @click="emit('toggle-type', type)"
      >
        <i
          class="graph-type-swatch"
          :style="{ backgroundColor: getGraphNodeCategoryColor(type) }"
          aria-hidden="true"
        />
        <span class="graph-filter-option__name">{{ type }}</span>
        <small>{{ props.nodeTypeCounts[type] ?? 0 }}</small>
      </button>
    </div>
    <p
      class="sr-only"
      aria-live="polite"
    >
      {{ filterSummary }}，{{ props.visibleNodeCount }} / {{ props.totalNodeCount }} 个节点
    </p>
  </fieldset>
</template>
