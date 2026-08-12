<script setup lang="ts">
import AppIcon from '../primitives/AppIcon.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'

export type SectionCardItem = {
  icon: string
  label: string
  value: number | string
  tone?: 'primary' | 'success' | 'violet' | 'warning' | 'danger'
}

defineProps<{
  items: SectionCardItem[]
  label: string
}>()
</script>

<template>
  <section
    class="section-cards"
    :aria-label="label"
  >
    <div
      v-for="item in items"
      :key="item.label"
      v-smooth-corner
      class="section-card"
      :data-tone="item.tone || 'primary'"
    >
      <div class="section-card-header">
        <span>{{ item.label }}</span>
        <span class="section-card-icon">
          <AppIcon :name="item.icon" />
        </span>
      </div>
      <div class="section-card-content">
        <strong class="section-card-value">
          {{ item.value }}
        </strong>
      </div>
    </div>
  </section>
</template>
