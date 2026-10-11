<script setup lang="ts">
import { computed } from 'vue'
import {
  IconAlertCircle,
  IconArrowUpRight,
  IconBrandYoutube,
  IconDotsVertical,
  IconFileDescription,
  IconFileSpreadsheet,
  IconFileTypeDoc,
  IconFileTypePdf,
  IconFileTypePpt,
  IconFileTypeTxt,
  IconFileText,
  IconLink,
  IconLoader2,
  IconSparkles,
} from '@/components/icons/lucide-motion-adapter'
import {
  formatResourceSize,
  isExtractableResource,
  isResourceExtractionActive,
  resourceActionLabel,
  resourceCandidateCount,
  resourceExtractionActionLabel,
  resourceFileTypeLabel,
  resourceProcessingStatus,
  resourcePreviewText,
  supportsResourceExtraction,
} from '../../domain/resourceModel'
import type { ExtractionTask, Resource } from '../../types'
import { formatDate } from '../../lib/dateFormat'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

const props = withDefaults(defineProps<{
  resource: Resource
  task?: ExtractionTask
  extractingId?: number | null
  openingId?: number | null
  compact?: boolean
}>(), {
  task: undefined,
  extractingId: null,
  openingId: null,
  compact: false,
})

const emit = defineEmits<{
  extract: [resource: Resource]
  open: [resource: Resource]
}>()

const isActive = computed(() => isResourceExtractionActive(props.task))
const processingStatus = computed(() => resourceProcessingStatus(props.resource, props.task))
const previewText = computed(() => resourcePreviewText(props.resource, props.task))
const fileTypeLabel = computed(() => resourceFileTypeLabel(props.resource.file_type))
const extractionLabel = computed(() => resourceExtractionActionLabel(props.task))
const candidateCountLabel = computed(() => {
  const count = resourceCandidateCount(props.resource, props.task)
  return count === '—' ? count : `${count} 个知识点`
})

function uploadedAt(value: string) {
  return formatDate(value, 'compact') ?? '—'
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
  <article
    class="workspace-resource-row"
    :class="{
      'course-resource-row--compact': props.compact,
      'course-resource-row--active': isActive,
    }"
    :title="props.resource.original_filename"
    role="row"
  >
    <div
      class="course-resource-row__info"
      role="cell"
    >
      <div
        class="workspace-resource-icon"
        :data-file-type="props.resource.file_type.toLowerCase()"
      >
        <component
          :is="resolveIcon(props.resource.file_type)"
          aria-hidden="true"
        />
      </div>

      <div class="course-resource-row__copy">
        <h4>{{ props.resource.original_filename }}</h4>
        <p class="course-resource-row__preview">
          {{ previewText }}
        </p>
        <div class="course-resource-row__mobile-meta">
          {{ fileTypeLabel }}
          <span aria-hidden="true">·</span>
          {{ formatResourceSize(props.resource.file_size) }}
          <span aria-hidden="true">·</span>
          {{ uploadedAt(props.resource.created_at) }}
        </div>
      </div>
    </div>

    <span
      v-if="!props.compact"
      class="course-resource-row__type"
      role="cell"
    >
      {{ fileTypeLabel }}
    </span>
    <span
      v-if="!props.compact"
      class="course-resource-row__size"
      role="cell"
    >
      {{ formatResourceSize(props.resource.file_size) }}
    </span>
    <span
      v-if="!props.compact"
      class="course-resource-row__uploaded"
      role="cell"
    >
      {{ uploadedAt(props.resource.created_at) }}
    </span>
    <span
      class="course-resource-parse-status"
      :data-state="processingStatus.tone"
      role="cell"
    >
      <span
        class="course-resource-parse-status__icon"
        aria-hidden="true"
      >
        <svg
          v-if="processingStatus.tone === 'success'"
          class="course-resource-parse-status__check"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3 8 6 11 13 5" />
        </svg>
        <IconLoader2
          v-else-if="processingStatus.tone === 'active'"
          class="animate-spin"
        />
        <IconAlertCircle v-else-if="processingStatus.tone === 'error'" />
        <IconFileText v-else />
      </span>
      {{ processingStatus.label }}
    </span>
    <span
      v-if="!props.compact"
      class="course-resource-row__candidate-count"
      role="cell"
    >
      {{ candidateCountLabel }}
    </span>

    <div
      class="course-resource-row__actions"
      role="cell"
    >
      <Button
        variant="ghost"
        size="sm"
        :disabled="props.openingId === props.resource.id"
        :aria-label="`${resourceActionLabel(props.resource.file_type)}资源 ${props.resource.original_filename}`"
        class="course-resource-preview-action"
        @click="emit('open', props.resource)"
      >
        <span>{{ props.openingId === props.resource.id ? '打开中...' : '预览' }}</span>
        <IconArrowUpRight aria-hidden="true" />
      </Button>

      <DropdownMenu v-if="!props.compact">
        <DropdownMenuTrigger as-child>
          <Button
            variant="ghost"
            size="icon"
            class="course-resource-more-action"
            :aria-label="`更多操作：${props.resource.original_filename}`"
          >
            <IconDotsVertical aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem @select="emit('open', props.resource)">
            <IconFileText aria-hidden="true" />
            打开资料
          </DropdownMenuItem>
          <DropdownMenuItem
            v-if="supportsResourceExtraction(props.resource)"
            :disabled="!isExtractableResource(props.resource) || props.extractingId === props.resource.id || isActive"
            @select="emit('extract', props.resource)"
          >
            <IconSparkles aria-hidden="true" />
            {{ extractionLabel }}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button
        v-else-if="supportsResourceExtraction(props.resource)"
        variant="secondary"
        size="sm"
        :disabled="!isExtractableResource(props.resource) || props.extractingId === props.resource.id || isActive"
        :aria-busy="props.extractingId === props.resource.id || isActive ? 'true' : undefined"
        :aria-label="`${extractionLabel}：${props.resource.original_filename}`"
        @click="emit('extract', props.resource)"
      >
        <IconSparkles
          aria-hidden="true"
          :class="{ 'animate-spin': props.extractingId === props.resource.id || isActive }"
        />
        <span>{{ extractionLabel }}</span>
      </Button>
    </div>
  </article>
</template>

<style scoped src="./ResourceListRow.css" />
