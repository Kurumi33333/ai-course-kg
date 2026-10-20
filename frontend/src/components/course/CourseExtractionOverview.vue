<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowUpRight,
  ChevronRight,
  FileText,
  UsersRound,
} from '@/components/icons/lucide-motion-adapter'
import type { ExtractionTask, Resource } from '../../types'
import {
  isExtractionTaskCompleted,
  isExtractionTaskFailed,
  isExtractionTaskRunning,
  extractionTaskStatusLabel,
  summarizeExtractionTasks,
} from '../../domain/extractionTaskModel'
import {
  createResourceNameIndex,
  extractionTaskResourceName,
} from '../../domain/resourceModel'
import { formatShortDateTime } from '../../lib/dateFormat'
import { courseRoutes } from '@/lib/routes'
import ErrorState from '../primitives/ErrorState.vue'
import LoadingState from '../primitives/LoadingState.vue'
import ExtractionTaskStatusIcon from './ExtractionTaskStatusIcon.vue'
import AnimatedList from '../motion/AnimatedList.vue'

const props = defineProps<{
  courseId: number
  resourceCount: number
  resourceLoading: boolean
  nodeCount: number
  resources: Resource[]
  tasks: ExtractionTask[]
  taskTotal: number
  taskLoading: boolean
  taskError: string
}>()

const emit = defineEmits<{ retry: [] }>()

const resourceNamesById = computed(() => createResourceNameIndex(props.resources))

const recentTasks = computed(() => props.tasks.slice(0, 3))
const taskKey = (task: ExtractionTask) => task.id
const taskSummary = computed(() => summarizeExtractionTasks(props.tasks))
const pendingReviewCount = computed(() => taskSummary.value.pendingCandidates)
const hasActiveTask = computed(() => taskSummary.value.inProgress > 0)
const completedTaskCount = computed(() => taskSummary.value.completed)
const failedTaskCount = computed(() => taskSummary.value.failed)
const nextAction = computed(() => {
  if (props.taskLoading || hasActiveTask.value) return null
  if (pendingReviewCount.value > 0) return { label: `下一步：去审核 ${pendingReviewCount.value} 项`, to: courseRoutes.review(props.courseId) }
  if (props.nodeCount > 0) return { label: '下一步：查看知识图谱', to: courseRoutes.graph(props.courseId) }
  return null
})
const extractionState = computed(() => {
  if (props.taskLoading) return 'idle'
  if (hasActiveTask.value) return 'active'
  if (failedTaskCount.value > 0) return 'error'
  return completedTaskCount.value > 0 ? 'complete' : 'idle'
})
const reviewState = computed(() => {
  if (props.taskLoading) return 'idle'
  if (pendingReviewCount.value > 0) return 'active'
  return completedTaskCount.value > 0 ? 'complete' : 'idle'
})
const resourceState = computed(() => {
  if (props.resourceLoading) return 'idle'
  return props.resourceCount > 0 ? 'complete' : 'active'
})

function resourceName(task: ExtractionTask) {
  return extractionTaskResourceName(task, resourceNamesById.value)
}

function statusDetail(task: ExtractionTask) {
  if (isExtractionTaskCompleted(task.status)) {
    if (task.error_message) return `AI 抽取未成功，已退回规则抽取（${task.candidate_node_count} 个知识点）`
    if (!task.candidate_node_count) return '未抽取到知识点，请确认资料是课程内容'
    return `成功抽取 ${task.candidate_node_count} 个知识点`
  }
  if (isExtractionTaskFailed(task.status)) return task.error_message || '任务未能完成，可在任务页重试。'
  if (isExtractionTaskRunning(task.status)) return '正在识别知识点与关系'
  return '等待可用的抽取资源'
}

function taskTime(task: ExtractionTask) {
  return formatShortDateTime(task.updated_at || task.created_at)
}
</script>

<template>
  <aside
    class="course-extraction-overview"
    aria-label="抽取概况"
  >
    <header class="course-extraction-overview__header">
      <div>
        <div class="course-extraction-overview__title">
          <FileText aria-hidden="true" />
          <h2>抽取概况</h2>
        </div>
        <p>跟踪课程资料的抽取与审核进度。</p>
      </div>
      <RouterLink
        class="course-overview-all-link"
        :to="courseRoutes.extraction(courseId)"
      >
        全部任务
        <ArrowUpRight aria-hidden="true" />
      </RouterLink>
    </header>

    <ol class="course-overview-flow">
      <li
        :data-state="resourceState"
        :aria-current="resourceState === 'active' ? 'step' : undefined"
      >
        <span class="course-overview-flow__marker">1</span>
        <div>
          <RouterLink
            class="course-overview-flow__link"
            :to="courseRoutes.resources(courseId)"
          >
            <strong>资料</strong>
          </RouterLink>
          <small>{{ resourceLoading ? '正在加载' : `${resourceCount} 份课程资料` }}</small>
        </div>
      </li>
      <li
        :data-state="extractionState"
        :aria-current="extractionState === 'active' || extractionState === 'error' ? 'step' : undefined"
      >
        <span class="course-overview-flow__marker">2</span>
        <div>
          <RouterLink
            class="course-overview-flow__link"
            :to="courseRoutes.extraction(courseId)"
          >
            <strong>抽取</strong>
          </RouterLink>
          <small>{{ taskLoading ? '正在加载' : `${taskTotal} 个任务` }}</small>
        </div>
      </li>
      <li
        :data-state="reviewState"
        :aria-current="reviewState === 'active' ? 'step' : undefined"
      >
        <span class="course-overview-flow__marker">3</span>
        <div>
          <RouterLink
            class="course-overview-flow__link"
            :to="courseRoutes.review(courseId)"
          >
            <strong>审核</strong>
          </RouterLink>
          <small>{{ taskLoading ? '正在加载' : `${pendingReviewCount} 项待确认` }}</small>
        </div>
      </li>
      <li :data-state="nodeCount > 0 ? 'complete' : 'idle'">
        <span class="course-overview-flow__marker">4</span>
        <div>
          <RouterLink
            class="course-overview-flow__link"
            :to="courseRoutes.graph(courseId)"
            aria-label="查看正式知识图谱"
          >
            <strong>图谱</strong>
          </RouterLink>
          <small>{{ nodeCount }} 个正式节点</small>
        </div>
      </li>
    </ol>

    <section class="course-overview-recent">
      <div class="course-overview-section-heading">
        <h3>最近任务</h3>
      </div>

      <ErrorState
        v-if="taskError"
        class="course-overview-error"
        :message="taskError"
        show-retry
        @retry="emit('retry')"
      />
      <LoadingState
        v-else-if="taskLoading && !tasks.length"
        class="course-overview-loading"
        label="正在加载抽取任务..."
      />
      <AnimatedList
        v-else-if="recentTasks.length"
        :items="recentTasks"
        :get-key="taskKey"
        as="div"
        class="course-overview-task-list"
      >
        <template #default="{ item: task }">
          <article
            class="course-overview-task"
            :data-status="task.status"
          >
            <span
              class="course-overview-task__icon"
              aria-hidden="true"
            >
              <ExtractionTaskStatusIcon :status="task.status" />
            </span>
            <div class="course-overview-task__copy">
              <div class="course-overview-task__topline">
                <h4 :title="resourceName(task)">
                  {{ resourceName(task) }}
                </h4>
                <time v-if="taskTime(task)">{{ taskTime(task) }}</time>
              </div>
              <p>{{ statusDetail(task) }}</p>
              <span class="course-overview-task__status">{{ extractionTaskStatusLabel(task.status) }}</span>
            </div>
          </article>
        </template>
      </AnimatedList>
      <p
        v-else
        class="course-overview-empty"
      >
        从课程资料发起智能抽取后，任务会显示在这里。
      </p>
    </section>

    <footer
      v-if="nextAction"
      class="course-overview-review"
    >
      <RouterLink
        data-slot="button"
        class="course-overview-review__action"
        :to="nextAction.to"
      >
        <UsersRound aria-hidden="true" />
        {{ nextAction.label }}
        <ChevronRight aria-hidden="true" />
      </RouterLink>
    </footer>
  </aside>
</template>

<style
  scoped
  src="./CourseExtractionOverview.css"
/>
