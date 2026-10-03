<script setup lang="ts">
import CourseWorkspaceSection from './CourseWorkspaceSection.vue'
import EmptyState from '../primitives/EmptyState.vue'
import ErrorState from '../primitives/ErrorState.vue'
import LoadingState from '../primitives/LoadingState.vue'
import ResourceList from './ResourceList.vue'
import type { ExtractionTask, Resource } from '../../types'

type ResourceSummary = {
  total: number
  ready: number
  size: string
}

defineProps<{
  resources: Resource[]
  tasks: ExtractionTask[]
  summary: ResourceSummary
  extractingId: number | null
  openingId: number | null
  uploadError: string
  pageError: string
  page: number
  pageCount: number
  total: number
  loading: boolean
  compact?: boolean
}>()

const emit = defineEmits<{
  'retry-upload': []
  'retry-page': []
  'change-page': [page: number]
  extract: [resource: Resource]
  open: [resource: Resource]
}>()
</script>

<template>
  <CourseWorkspaceSection
    kind="resource"
    title="课程资源库"
    description="支持 PDF、DOCX、TXT 自动解析；PPTX 和网页可作为补充参考资料。"
    summary-label="课程资料概览"
    pagination-label="资源"
    :metrics="[{ value: total, label: '份资料' }, { value: summary.ready, label: '可抽取' }, { value: summary.size, label: '文件总量' }]"
    :page="page"
    :page-count="pageCount"
    :total="total"
    :loading="loading"
    @change-page="emit('change-page', $event)"
  >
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

    <LoadingState
      v-if="loading && !resources.length && !pageError"
      class="course-resource-loading"
      label="正在加载课程资料..."
    />

    <EmptyState
      v-else-if="!resources.length && !pageError"
      class="course-resource-empty"
      title="暂无资源"
      description="上传课程资料后，可继续解析并抽取知识。"
      image="/images/course-resources-empty-v2.png"
    />

    <ResourceList
      v-else-if="resources.length"
      class="course-resource-list"
      :resources="resources"
      :tasks="tasks"
      :extracting-id="extractingId"
      :opening-id="openingId"
      :compact="compact"
      @extract="emit('extract', $event)"
      @open="emit('open', $event)"
    />
  </CourseWorkspaceSection>
</template>
