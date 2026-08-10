<script setup lang="ts">
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import AppIcon from './AppIcon.vue'

withDefaults(defineProps<{
  title: string
  description?: string
  icon?: string
}>(), {
  description: '',
  icon: 'search',
})
</script>

<template>
  <Empty
    class="empty-state rounded-[var(--kg-radius-xl)] border border-dashed border-border bg-card/70"
    role="status"
    aria-live="polite"
  >
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <AppIcon :name="icon" />
      </EmptyMedia>
      <EmptyTitle>{{ title }}</EmptyTitle>
      <EmptyDescription v-if="description">
        {{ description }}
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent v-if="$slots.default">
      <slot />
    </EmptyContent>
  </Empty>
</template>
