<script setup lang="ts">
import type { Resource } from '../../types'
import { isExtractableResource } from '../../domain/resourceModel'
import StatusBadge from '../primitives/StatusBadge.vue'
import AppButton from '../primitives/AppButton.vue'
import AppIcon from '../primitives/AppIcon.vue'

const props = defineProps<{ resources: Resource[]; extractingId?: number | null; openingId?: number | null }>()
defineEmits<{ extract: [resource: Resource]; open: [resource: Resource] }>()

function fileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function uploadedAt(value: string) {
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit' }).format(new Date(value))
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

function resourceAction(fileType: string) {
  if (fileType === 'link') return '访问'
  if (fileType === 'mp4') return '播放'
  return '预览'
}
</script>

<template>
  <div class="resource-list">
    <article
      v-for="resource in resources"
      :key="resource.id"
      class="resource-row"
      :title="resource.original_filename"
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
        icon="arrowUpRight"
        variant="ghost"
        size="sm"
        :loading="props.openingId === resource.id"
        :label="`${resourceAction(resource.file_type)}资源 ${resource.original_filename}`"
        @click="$emit('open', resource)"
      >
        {{ resourceAction(resource.file_type) }}
      </AppButton>
      <AppButton
        icon="sparkles"
        variant="secondary"
        :disabled="!isExtractableResource(resource)"
        :loading="extractingId === resource.id"
        @click="$emit('extract', resource)"
      >
        智能抽取
      </AppButton>
    </article>
  </div>
</template>
