<script setup lang="ts">
import { computed } from 'vue'
import { motion } from 'motion-v'
import CourseWorkspaceSection from './CourseWorkspaceSection.vue'
import EmptyState from '../primitives/EmptyState.vue'
import ErrorState from '../primitives/ErrorState.vue'
import LoadingState from '../primitives/LoadingState.vue'
import ResourceList from './ResourceList.vue'
import ExtractionRitual from './ExtractionRitual.vue'
import ExtractionLlmStatus from './ExtractionLlmStatus.vue'
import { FolderUp } from '../icons/lucide-motion-adapter'
import { useReducedMotion } from '../../design/useReducedMotion'
import { motionTokens } from '../../design/motion'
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
  operationError?: string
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

const reducedMotion = useReducedMotion()
const uploadIconAnimation = computed(() => (
  reducedMotion.value
    ? { y: 0 }
    : { y: [0, -motionTokens.distance.cardHover] }
))
const uploadIconTransition = computed(() => ({
  duration: reducedMotion.value ? 0 : motionTokens.duration.pulse,
  ease: motionTokens.easing.out,
  repeat: reducedMotion.value ? 0 : Infinity,
  repeatType: 'reverse' as const,
}))
</script>

<template>
  <CourseWorkspaceSection
    kind="resource"
    title="课程资源库"
    description="支持 PDF、DOCX、TXT 自动解析；PPTX 和网页可作为补充参考资料。"
    summary-label="课程资料概览"
    pagination-label="资源"
    :metrics="[{ value: summary.ready, label: '可抽取' }, { value: summary.size, label: '文件总量' }]"
    :page="page"
    :page-count="pageCount"
    :total="total"
    :loading="loading"
    @change-page="emit('change-page', $event)"
  >
    <ExtractionRitual
      v-if="!compact"
      :tasks="tasks"
      :resources="resources"
    />
    <ExtractionLlmStatus v-if="!compact" />
    <ErrorState
      v-if="operationError"
      :message="operationError"
    />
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
    >
      <template #media>
        <motion.span
          class="course-resource-empty__upload-motion"
          aria-hidden="true"
          :initial="false"
          :animate="uploadIconAnimation"
          :transition="uploadIconTransition"
        >
          <FolderUp
            :size="64"
            class="course-resource-empty__upload-icon"
            :animate-on-hover="false"
          />
        </motion.span>
      </template>
      <slot name="empty-action" />
    </EmptyState>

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
