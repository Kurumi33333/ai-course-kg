<script setup lang="ts">
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import AppIcon from '../primitives/AppIcon.vue'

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
    <Card
      v-for="item in items"
      :key="item.label"
      class="section-card"
      :data-tone="item.tone || 'primary'"
    >
      <CardHeader class="section-card-header">
        <CardDescription>{{ item.label }}</CardDescription>
        <span class="section-card-icon">
          <AppIcon :name="item.icon" />
        </span>
      </CardHeader>
      <CardContent class="section-card-content">
        <CardTitle class="section-card-value">
          {{ item.value }}
        </CardTitle>
      </CardContent>
    </Card>
  </section>
</template>
