<script setup lang="ts">
import {
  IconArrowUpRight,
  IconBrandYoutube,
  IconFileDescription,
  IconFileSpreadsheet,
  IconFileTypeDoc,
  IconFileTypePdf,
  IconFileTypePpt,
  IconFileTypeTxt,
  IconLink,
  IconSparkles,
} from '@tabler/icons-vue'
import type { Resource } from '../../types'
import { formatResourceSize, resourceActionLabel, isExtractableResource, isParsedResource, supportsResourceExtraction } from '../../domain/resourceModel'
import { Button } from '../ui/button'

const props = defineProps<{
  resources: Resource[]
  extractingId?: number | null
  openingId?: number | null
}>()

defineEmits<{
  extract: [resource: Resource]
  open: [resource: Resource]
}>()

function uploadedAt(value: string) {
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit' }).format(new Date(value))
}

function resolveIcon(fileType: string) {
  const type = fileType.toLowerCase()
  if (type === 'pdf') return IconFileTypePdf
  if (type === 'doc' || type === 'docx') return IconFileTypeDoc
  if (type === 'txt') return IconFileTypeTxt
  if (type === 'pptx' || type === 'ppt') return IconFileTypePpt
  if (type === 'xlsx' || type === 'xls') return IconFileSpreadsheet
  if (type === 'mp4' || type === 'video') return IconBrandYoutube
  if (type === 'link') return IconLink
  return IconFileDescription
}

</script>

<template>
  <div>
    <article
      v-for="resource in resources"
      :key="resource.id"
      class="workspace-resource-row"
      :title="resource.original_filename"
    >
      <!-- File Info -->
      <div class="course-resource-row__info">
        <div class="workspace-resource-icon">
          <component
            :is="resolveIcon(resource.file_type)"
            class="size-5 text-foreground"
          />
        </div>

        <div class="course-resource-row__copy">
          <div class="course-resource-row__heading">
            <h4>
              {{ resource.original_filename }}
            </h4>
            <span class="course-resource-row__type">
              {{ resource.file_type }}
            </span>
          </div>

          <div class="course-resource-row__meta">
            <span>{{ formatResourceSize(resource.file_size) }}</span>
            <span class="text-border">·</span>
            <span>{{ uploadedAt(resource.created_at) }} 上传</span>
          </div>
        </div>
      </div>

      <span
        class="course-resource-parse-status"
        :data-parsed="supportsResourceExtraction(resource) && isParsedResource(resource) ? 'true' : undefined"
      >
        {{ !supportsResourceExtraction(resource) ? '参考资源' : isParsedResource(resource) ? '已解析' : resource.parse_status || '—' }}
      </span>

      <!-- Action Buttons -->
      <div class="course-resource-row__actions">
        <Button
          variant="ghost"
          size="sm"
          :disabled="props.openingId === resource.id"
          :aria-label="`${resourceActionLabel(resource.file_type)}资源 ${resource.original_filename}`"
          @click="$emit('open', resource)"
        >
          <span>{{ props.openingId === resource.id ? '打开中...' : resourceActionLabel(resource.file_type) }}</span>
          <IconArrowUpRight class="size-3.5" />
        </Button>

        <Button
          v-if="supportsResourceExtraction(resource)"
          variant="secondary"
          size="sm"
          :disabled="!isExtractableResource(resource) || props.extractingId === resource.id"
          :aria-busy="props.extractingId === resource.id ? 'true' : undefined"
          @click="$emit('extract', resource)"
        >
          <IconSparkles
            class="size-3.5 text-foreground"
            :class="{ 'animate-spin': props.extractingId === resource.id }"
          />
          <span>智能抽取</span>
        </Button>
      </div>
    </article>
  </div>
</template>

