<script setup lang="ts">
import AppIcon from './AppIcon.vue'

type MetricStripItem = {
  icon: string
  label: string
  value: number | string
}

defineProps<{
  items: MetricStripItem[]
  label: string
}>()
</script>

<template>
  <section
    class="app-metric-strip"
    :aria-label="label"
  >
    <article
      v-for="item in items"
      :key="item.label"
      class="app-metric-item"
    >
      <span class="app-metric-icon"><AppIcon :name="item.icon" /></span>
      <span class="app-metric-copy">
        <strong>{{ item.value }}</strong>
        <small>{{ item.label }}</small>
      </span>
    </article>
  </section>
</template>
