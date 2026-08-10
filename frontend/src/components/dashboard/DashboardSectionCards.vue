<script setup lang="ts">
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export type DashboardSectionCardItem = {
  label: string
  value: number | string
  detail: string
}

defineProps<{
  items: DashboardSectionCardItem[]
}>()
</script>

<template>
  <div class="grid grid-cols-1 gap-4 px-4 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
    <Card
      v-for="item in items"
      :key="item.label"
      class="border-border bg-card text-card-foreground gap-3 py-4"
    >
      <CardHeader class="px-4">
        <CardDescription>{{ item.label }}</CardDescription>
        <CardTitle class="text-2xl font-semibold tabular-nums">
          {{ item.value }}
        </CardTitle>
      </CardHeader>
      <div class="px-4 text-sm font-medium text-muted-foreground">
        {{ item.detail }}
      </div>
    </Card>
  </div>
</template>
