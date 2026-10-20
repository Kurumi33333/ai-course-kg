<script setup lang="ts">
import CourseWorkspaceSection from './CourseWorkspaceSection.vue'
import EmptyState from '../primitives/EmptyState.vue'
import ErrorState from '../primitives/ErrorState.vue'
import LoadingState from '../primitives/LoadingState.vue'
import ExtractionTaskList from './ExtractionTaskList.vue'
import ExtractionLlmStatus from './ExtractionLlmStatus.vue'
import type { ExtractionTask } from '../../types'

type TaskSummary = {
  total: number
  running: number
  completed: number
}

defineProps<{
  tasks: ExtractionTask[]
  summary: TaskSummary
  operationError: string
  pageError: string
  retryingId: number | null
  page: number
  pageCount: number
  total: number
  loading: boolean
}>()

const emit = defineEmits<{
  'retry-page': []
  'change-page': [page: number]
  retry: [task: ExtractionTask]
}>()
</script>

<template>
  <CourseWorkspaceSection
    kind="extraction"
    title="抽取任务"
    summary-label="本页任务概览"
    pagination-label="任务"
    :metrics="[{ value: summary.total, label: '本页任务' }, { value: summary.running, label: '处理中/排队' }, { value: summary.completed, label: '已完成' }]"
    :page="page"
    :page-count="pageCount"
    :total="total"
    :loading="loading"
    @change-page="emit('change-page', $event)"
  >
    <ExtractionLlmStatus />
    <ErrorState
      v-if="operationError"
      :message="operationError"
    />
    <ErrorState
      v-if="pageError"
      :message="pageError"
      show-retry
      @retry="emit('retry-page')"
    />

    <LoadingState
      v-if="loading && !tasks.length && !pageError"
      class="course-extraction-loading"
      label="正在加载抽取任务..."
    />

    <EmptyState
      v-else-if="!tasks.length && !pageError"
      class="course-extraction-empty"
      title="暂无抽取任务"
      description="从课程资源发起智能抽取后，任务会显示在这里。"
      image="/images/course-extraction-empty-v2.png"
    />

    <ExtractionTaskList
      v-else-if="tasks.length"
      class="course-extraction-list"
      :tasks="tasks"
      :retrying-id="retryingId"
      @retry="emit('retry', $event)"
    />
  </CourseWorkspaceSection>
</template>
