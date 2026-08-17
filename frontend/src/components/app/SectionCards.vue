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
    class="section-cards grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4"
    :aria-label="label"
  >
    <div
      v-for="item in items"
      :key="item.label"
      v-smooth-corner
      class="section-card flex flex-col justify-between p-4 md:p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs transition-colors hover:border-foreground/20"
      :data-tone="item.tone || 'primary'"
    >
      <div class="section-card-header flex items-center justify-between gap-2">
        <span class="text-xs md:text-sm font-medium text-muted-foreground">{{ item.label }}</span>
        <span class="section-card-icon flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground shrink-0">
          <AppIcon
            :name="item.icon"
            :size="16"
          />
        </span>
      </div>
      <div class="section-card-content mt-3">
        <strong class="section-card-value text-2xl font-bold tracking-tight text-foreground font-mono">
          {{ item.value }}
        </strong>
      </div>
    </div>
  </section>
</template>
