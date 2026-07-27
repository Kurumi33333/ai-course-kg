<script setup lang="ts">
import type { Resource } from '../../types'
import StatusBadge from '../primitives/StatusBadge.vue'
import AppButton from '../primitives/AppButton.vue'
import AppIcon from '../primitives/AppIcon.vue'

defineProps<{ resources: Resource[]; extractingId?: number | null }>()
defineEmits<{ extract: [resource: Resource] }>()

function fileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function uploadedAt(value: string) {
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit' }).format(new Date(value))
}

function canExtract(status: string) {
  return status === 'parsed'
}

function resourceIcon(fileType: string) {
  if (fileType === 'link') return 'resourceLink'
  if (fileType === 'pptx') return 'resourcePresentation'
  if (fileType === 'mp4') return 'resourceVideo'
  return 'file'
}

function resourceTone(fileType: string) {
  if (fileType === 'link') return 'link'
  if (fileType === 'pptx') return 'presentation'
  if (fileType === 'mp4') return 'video'
  return 'document'
}
</script>

<template>
  <div class="resource-list">
    <article
      v-for="resource in resources"
      :key="resource.id"
      class="resource-row"
    >
      <span
        class="resource-file-icon"
        :data-tone="resourceTone(resource.file_type)"
      >
        <AppIcon :name="resourceIcon(resource.file_type)" />
      </span>
      <span class="resource-row-copy">
        <strong>{{ resource.original_filename }}</strong>
        <span>
          <StatusBadge
            :value="resource.file_type"
            tone="muted"
          />
          <StatusBadge :value="resource.parse_status" />
        </span>
      </span>
      <span class="resource-row-meta"><strong>{{ fileSize(resource.file_size) }}</strong><small>{{ uploadedAt(resource.created_at) }} 上传</small></span>
      <AppButton
        icon="sparkles"
        variant="secondary"
        :disabled="!canExtract(resource.parse_status)"
        :loading="extractingId === resource.id"
        @click="$emit('extract', resource)"
      >
        智能抽取
      </AppButton>
    </article>
  </div>
</template>
