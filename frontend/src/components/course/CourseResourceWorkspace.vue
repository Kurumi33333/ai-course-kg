<script setup lang="ts">
import CourseWorkspaceSection from './CourseWorkspaceSection.vue'
import EmptyState from '../primitives/EmptyState.vue'
import ErrorState from '../primitives/ErrorState.vue'
import LoadingState from '../primitives/LoadingState.vue'
import ResourceList from './ResourceList.vue'
import type { Resource } from '../../types'

type ResourceSummary = {
  total: number
  ready: number
  size: string
}

defineProps<{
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
    title="课程资料"
    description="TXT、DOCX、PDF 支持抽取；网页、课件与视频仅供参考。"
    summary-label="本页资源概览"
    pagination-label="资源"
    :metrics="[{ value: summary.total, label: '本页资源' }, { value: summary.ready, label: '可抽取' }, { value: summary.size, label: '合计' }]"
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
      :extracting-id="extractingId"
      :opening-id="openingId"
      @extract="emit('extract', $event)"
      @open="emit('open', $event)"
    />
  </CourseWorkspaceSection>
</template>
