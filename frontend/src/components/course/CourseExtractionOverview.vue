<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowUpRight,
  IconChevronRight,
  IconCheck,
  IconClock,
  IconFileText,
  IconLoader2,
  IconX,
  IconUsersGroup,
} from '@tabler/icons-vue'
import type { ExtractionTask, Resource } from '../../types'
import ErrorState from '../primitives/ErrorState.vue'
import LoadingState from '../primitives/LoadingState.vue'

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

const resourceNameById = computed(() => new Map(
  props.resources.map((resource) => [resource.id, resource.original_filename]),
))

const recentTasks = computed(() => props.tasks.slice(0, 3))
const pendingNodeCount = computed(() => props.tasks.reduce(
  (sum, task) => sum + (task.pending_candidate_node_count ?? 0),
  0,
))
const pendingRelationCount = computed(() => props.tasks.reduce(
  (sum, task) => sum + (task.pending_candidate_relation_count ?? 0),
  0,
))
const pendingReviewCount = computed(() => pendingNodeCount.value + pendingRelationCount.value)
const hasActiveTask = computed(() => props.tasks.some(
  (task) => task.status === 'running' || task.status === 'pending',
))
const completedTaskCount = computed(() => props.tasks.filter((task) => task.status === 'completed').length)
const failedTaskCount = computed(() => props.tasks.filter((task) => task.status === 'failed').length)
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
  return resourceNameById.value.get(task.resource_id) || `课程资料 #${task.resource_id}`
}

function statusLabel(status: string) {
  if (status === 'completed') return '已完成'
  if (status === 'running') return '抽取中'
  if (status === 'failed') return '失败'
  return '排队中'
}

function statusDetail(task: ExtractionTask) {
  if (task.status === 'completed') {
    return `成功抽取 ${task.candidate_node_count} 个知识点`
  }
  if (task.status === 'failed') return task.error_message || '任务未能完成，可在任务页重试。'
  if (task.status === 'running') return '正在识别知识点与关系'
  return '等待可用的抽取资源'
}

function taskTime(task: ExtractionTask) {
  const value = task.updated_at || task.created_at
  if (!value) return ''
  const date = new Date(value)
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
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
          <IconFileText aria-hidden="true" />
          <h2>抽取概况</h2>
        </div>
        <p>跟踪课程资料的抽取与审核进度。</p>
      </div>
      <RouterLink
        class="course-overview-all-link"
        :to="`/courses/${courseId}/extraction`"
      >
        全部任务
        <IconArrowUpRight aria-hidden="true" />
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
            :to="`/courses/${courseId}/resources`"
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
            :to="`/courses/${courseId}/extraction`"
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
            :to="`/courses/${courseId}/review`"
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
            :to="`/courses/${courseId}/graph`"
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
      <div
        v-else-if="recentTasks.length"
        class="course-overview-task-list"
      >
        <article
          v-for="task in recentTasks"
          :key="task.id"
          class="course-overview-task"
          :data-status="task.status"
        >
          <span
            class="course-overview-task__icon"
            aria-hidden="true"
          >
            <IconCheck v-if="task.status === 'completed'" />
            <IconX v-else-if="task.status === 'failed'" />
            <IconLoader2 v-else-if="task.status === 'running'" />
            <IconClock v-else />
          </span>
          <div class="course-overview-task__copy">
            <div class="course-overview-task__topline">
              <h4 :title="resourceName(task)">
                {{ resourceName(task) }}
              </h4>
              <time v-if="taskTime(task)">{{ taskTime(task) }}</time>
            </div>
            <p>{{ statusDetail(task) }}</p>
            <span class="course-overview-task__status">{{ statusLabel(task.status) }}</span>
          </div>
        </article>
      </div>
      <p
        v-else
        class="course-overview-empty"
      >
        从课程资料发起智能抽取后，任务会显示在这里。
      </p>
    </section>

    <footer class="course-overview-review">
      <RouterLink
        data-slot="button"
        class="course-overview-review__action"
        :to="`/courses/${courseId}/review`"
        :aria-label="`查看审核队列，${pendingReviewCount} 条待审核`"
      >
        <IconUsersGroup aria-hidden="true" />
        查看审核队列
        <IconChevronRight aria-hidden="true" />
      </RouterLink>
    </footer>
  </aside>
</template>
