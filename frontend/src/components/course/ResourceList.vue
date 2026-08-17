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
import { isExtractableResource } from '../../domain/resourceModel'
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

function fileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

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

function resourceAction(fileType: string) {
  if (fileType === 'link') return '访问'
  if (fileType === 'mp4') return '播放'
  return '预览'
}
</script>

<template>
  <div class="space-y-2">
    <article
      v-for="resource in resources"
      :key="resource.id"
      class="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-2xs transition-all duration-150 hover:border-border hover:shadow-xs"
      :title="resource.original_filename"
    >
      <!-- File Info -->
      <div class="flex items-center gap-3 min-w-0 flex-1">
        <div class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-foreground">
          <component
            :is="resolveIcon(resource.file_type)"
            class="size-5 text-foreground"
          />
        </div>

        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center gap-2">
            <h4 class="truncate text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
              {{ resource.original_filename }}
            </h4>
            <span class="inline-flex items-center rounded-md border border-border/60 bg-muted/60 px-1.5 py-0.2 text-[10px] font-mono uppercase text-muted-foreground">
              {{ resource.file_type }}
            </span>
          </div>

          <div class="flex items-center gap-3 text-[11px] text-muted-foreground font-mono">
            <span>{{ fileSize(resource.file_size) }}</span>
            <span class="text-border">·</span>
            <span>{{ uploadedAt(resource.created_at) }} 上传</span>
            <span
              v-if="resource.parse_status"
              class="text-border"
            >·</span>
            <span
              v-if="resource.parse_status"
              class="font-sans text-[10px]"
              :class="resource.parse_status === 'parsed' ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
            >
              {{ resource.parse_status === 'parsed' ? '已解析' : resource.parse_status }}
            </span>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
        <Button
          variant="ghost"
          size="sm"
          class="h-8 rounded-lg text-xs gap-1 text-muted-foreground hover:text-foreground shadow-none"
          :disabled="props.openingId === resource.id"
          :aria-label="`${resourceAction(resource.file_type)}资源 ${resource.original_filename}`"
          @click="$emit('open', resource)"
        >
          <span>{{ props.openingId === resource.id ? '打开中...' : resourceAction(resource.file_type) }}</span>
          <IconArrowUpRight class="size-3.5" />
        </Button>

        <Button
          variant="secondary"
          size="sm"
          class="h-8 rounded-lg text-xs gap-1 shadow-2xs"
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

