<script setup lang="ts">
import { Button } from '../ui/button'
import { vSmoothCorner } from '../../directives/smoothCorner'
import AppFilePicker from '../primitives/AppFilePicker.vue'
import AppIcon from '../primitives/AppIcon.vue'
import EmptyState from '../primitives/EmptyState.vue'
import ErrorState from '../primitives/ErrorState.vue'
import ResourceList from './ResourceList.vue'
import type { Resource } from '../../types'

type ResourceSummary = {
  total: number
  ready: number
  size: string
}

const props = withDefaults(defineProps<{
  resources: Resource[]
  summary: ResourceSummary
  extractingId: number | null
  openingId: number | null
  uploadError: string
  pageError: string
  page: number
  pageCount: number
  total: number
  loading: boolean
  isAdmin?: boolean
  uploadAccept?: string
  selectedFileName?: string
  uploading?: boolean
}>(), {
  isAdmin: false,
  uploadAccept: '',
  selectedFileName: undefined,
  uploading: false,
})

const emit = defineEmits<{
  'retry-upload': []
  'select-file': [file: File]
  'retry-page': []
  'change-page': [page: number]
  extract: [resource: Resource]
  open: [resource: Resource]
}>()
</script>

<template>
  <section
    v-smooth-corner
    class="workspace-section workspace-stack"
  >
    <header class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 pb-3.5">
      <div class="space-y-0.5">
        <div class="flex items-center gap-2">
          <span
            class="course-detail-section-icon"
            aria-hidden="true"
          >
            <AppIcon
              name="resource"
              :size="20"
            />
          </span>
          <h2 class="text-base font-bold tracking-tight text-foreground">
            课程资料
          </h2>
          <span class="rounded-full bg-muted px-2 py-0.2 text-xs font-mono font-semibold text-muted-foreground">
            {{ summary.total }}
          </span>
        </div>
        <p class="text-xs text-muted-foreground leading-relaxed max-w-sm">
          可上传并解析 TXT、DOCX、PDF；网页、PPTX、视频作为参考资源打开，不参与当前智能抽取。
        </p>
      </div>

      <div
        class="flex items-center gap-2 text-xs font-mono shrink-0"
        aria-label="资源概览"
      >
        <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-xs text-muted-foreground">
          <span>本页资源:</span>
          <strong class="text-foreground font-bold">{{ summary.total }}</strong>
        </span>
        <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-xs text-muted-foreground">
          <span>可抽取:</span>
          <strong class="text-foreground font-bold">{{ summary.ready }}</strong>
        </span>
        <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-xs text-muted-foreground">
          <span>容量:</span>
          <strong class="text-foreground font-bold">{{ summary.size }}</strong>
        </span>
      </div>
    </header>

    <ErrorState
      v-if="uploadError"
      :message="uploadError"
      show-retry
      @retry="emit('retry-upload')"
    />
    <ErrorState
      v-if="pageError"
      :message="pageError"
      show-retry
      @retry="emit('retry-page')"
    />

    <EmptyState
      v-if="!resources.length && !pageError"
      title="暂无资源"
      description="上传课程资料后，可继续解析并抽取知识。"
      image="/images/course-resources-empty-v2.png"
    >
      <AppFilePicker
        v-if="props.isAdmin && props.uploadAccept"
        :accept="props.uploadAccept"
        label="上传资源"
        :selected-file-name="props.selectedFileName"
        :loading="props.uploading"
        @select="emit('select-file', $event)"
      />
    </EmptyState>

    <ResourceList
      v-else-if="resources.length"
      :resources="resources"
      :extracting-id="extractingId"
      :opening-id="openingId"
      @extract="emit('extract', $event)"
      @open="emit('open', $event)"
    />

    <nav
      v-if="pageCount > 1"
      class="flex items-center justify-between border-t border-border/50 pt-3 text-xs"
      aria-label="资源分页"
    >
      <span class="text-muted-foreground font-medium">第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 条</span>
      <div class="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="outline"
          aria-label="资源上一页"
          :disabled="loading || page <= 1"
          @click="emit('change-page', page - 1)"
        >
          上一页
        </Button>
        <Button
          size="sm"
          variant="outline"
          aria-label="资源下一页"
          :disabled="loading || page >= pageCount"
          @click="emit('change-page', page + 1)"
        >
          下一页
        </Button>
      </div>
    </nav>
  </section>
</template>
