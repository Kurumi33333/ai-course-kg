<script setup lang="ts">
import { computed } from 'vue'
import { getGraphNodeCategoryColor } from '../../design/graphTheme'
import { Checkbox } from '../ui/checkbox'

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

function nodeCategoryColor(type?: string) {
  return getGraphNodeCategoryColor(type || '概念')
}
</script>

<template>
  <fieldset class="graph-type-filters">
    <legend>
      <span>节点类型</span>
      <small>{{ props.selectedTypes.length }} / {{ props.nodeTypes.length }}</small>
    </legend>
    <div class="graph-type-filters__options">
      <label
        class="graph-filter-option graph-filter-option--all"
        :data-active="allTypesSelected || undefined"
      >
        <Checkbox
          :model-value="allTypesSelected ? true : props.selectedTypes.length ? 'indeterminate' : false"
          :aria-checked="allTypesSelected ? 'true' : props.selectedTypes.length ? 'mixed' : 'false'"
          aria-label="筛选全部节点类型"
          @update:model-value="emit('toggle-all-types')"
        />
        <span class="graph-filter-option__name">全部</span>
        <small>{{ props.totalNodeCount }}</small>
      </label>
      <label
        v-for="type in props.nodeTypes"
        :key="type"
        class="graph-filter-option"
        :data-active="props.selectedTypes.includes(type) || undefined"
      >
        <Checkbox
          :model-value="props.selectedTypes.includes(type)"
          :aria-label="`筛选${type}节点`"
          @update:model-value="emit('toggle-type', type)"
        />
        <i
          class="graph-type-swatch"
          :style="{ backgroundColor: nodeCategoryColor(type) }"
          aria-hidden="true"
        />
        <span class="graph-filter-option__name">{{ type }}</span>
        <small>{{ props.nodeTypeCounts[type] ?? 0 }}</small>
      </label>
    </div>
    <p
      class="graph-filter-summary"
      aria-live="polite"
    >
      <span>{{ filterSummary }}</span>
      <strong>{{ props.visibleNodeCount }} / {{ props.totalNodeCount }}</strong>
      <span>个节点</span>
    </p>
  </fieldset>
</template>
