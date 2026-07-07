<script setup lang="ts">
import type { Resource } from '../../types'
import StatusBadge from '../primitives/StatusBadge.vue'
import AppButton from '../primitives/AppButton.vue'

defineProps<{ resources: Resource[]; extractingId?: number | null }>()
defineEmits<{ extract: [resource: Resource] }>()
</script>

<template>
  <div class="space-y-3">
    <article v-for="resource in resources" :key="resource.id" class="flex items-center justify-between rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)] bg-white p-4">
      <div>
        <p class="font-medium">{{ resource.original_filename }}</p>
        <div class="mt-2 flex items-center gap-2 text-xs text-slate-500">
          <StatusBadge :value="resource.file_type" tone="muted" />
          <StatusBadge :value="resource.parse_status" />
          <span>{{ Math.round(resource.file_size / 1024) }} KB</span>
        </div>
      </div>
      <AppButton icon="next" size="sm" :disabled="resource.parse_status !== 'parsed'" :loading="extractingId === resource.id" @click="$emit('extract', resource)">
        抽取
      </AppButton>
    </article>
  </div>
</template>
