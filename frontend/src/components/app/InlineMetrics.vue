<script setup lang="ts">
import AppIcon from '../primitives/AppIcon.vue'

export type InlineMetricItem = {
  icon: string
  label: string
  value: number | string
}

defineProps<{
  items: InlineMetricItem[]
  label: string
}>()
</script>

<template>
  <ul
    class="inline-metrics"
    :aria-label="label"
  >
    <li
      v-for="item in items"
      :key="item.label"
      class="inline-metric"
    >
      <AppIcon
        :name="item.icon"
        :size="18"
        aria-hidden="true"
      />
      <div>
        <strong>{{ item.value }}</strong>
        <span>{{ item.label }}</span>
      </div>
    </li>
  </ul>
</template>
