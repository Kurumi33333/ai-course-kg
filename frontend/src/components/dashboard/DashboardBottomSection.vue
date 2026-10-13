<script setup lang="ts">
import { computed, type Component } from 'vue'
import { RouterLink } from 'vue-router'
import { Clock, FileText, GitGraph } from '@/components/icons/lucide-motion-adapter'
import ErrorState from '../primitives/ErrorState.vue'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import AnimatedList from '../motion/AnimatedList.vue'
import type { Course, ExtractionTask, KnowledgeNode, Resource } from '../../types'
import {
  extractionTaskReviewStatusLabel,
  isExtractionTaskFailed,
  pendingCandidateCount,
} from '../../domain/extractionTaskModel'
import { appConfig } from '../../config'
import { dateTimestamp, formatShortDateTime } from '../../lib/dateFormat'
import { courseRoutes, nodeRoutes, routePaths } from '@/lib/routes'

const props = withDefaults(defineProps<{
  course?: Course | null
  resources?: Resource[]
  nodes?: KnowledgeNode[]
  tasks?: ExtractionTask[]
  loadError?: boolean
}>(), {
  course: null,
  resources: () => [],
  nodes: () => [],
  tasks: () => [],
  loadError: false,
})
const emit = defineEmits<{ retry: [] }>()
const hasCourseContent = computed(() => Boolean(props.course?.resource_count || props.course?.node_count))

interface ActivityItem {
  id: string
  title: string
  meta: string
  category: string
  route: string
  icon: Component
  dateValue: string
  timestamp: string | null
}

const recentActivity = computed<ActivityItem[]>(() => {
  const resourceEvents: ActivityItem[] = props.resources.map((resource) => ({
    id: `resource-${resource.id}`,
    title: resource.original_filename,
    meta: `资料 · ${resource.file_type.toUpperCase()} · 已上传`,
    category: '课程资源',
    route: props.course?.id ? courseRoutes.resources(props.course.id) : routePaths.courses,
    icon: FileText,
    dateValue: resource.created_at,
    timestamp: formatShortDateTime(resource.created_at),
  }))
  const nodeEvents: ActivityItem[] = props.nodes.map((node) => ({
    id: `node-${node.id}`,
    title: node.name,
    meta: `${node.type}${node.chapter ? ` · ${node.chapter}` : ''}`,
    category: '知识点',
    route: nodeRoutes.detail(node.id),
    icon: GitGraph,
    dateValue: node.updated_at || node.created_at || '',
    timestamp: formatShortDateTime(node.updated_at || node.created_at),
  }))
  const taskEvents: ActivityItem[] = props.tasks.map((task) => ({
    id: `task-${task.id}`,
    title: `抽取任务 #${task.id}`,
    meta: taskActivityLabel(task),
    category: '抽取任务',
    route: courseRoutes.extraction(task.course_id),
    icon: Clock,
    dateValue: task.updated_at || task.created_at || '',
    timestamp: formatShortDateTime(task.updated_at || task.created_at),
  }))

  return [...resourceEvents, ...nodeEvents, ...taskEvents]
    .sort((left, right) => dateTimestamp(right.dateValue) - dateTimestamp(left.dateValue))
    .slice(0, appConfig.dashboardActivityLimit)
})
const activityKey = (item: ActivityItem) => item.id

function taskActivityLabel(task: ExtractionTask) {
  const pendingCount = pendingCandidateCount(task)
  if (isExtractionTaskFailed(task.status)) {
    const failure = task.error_message ? `失败 · ${task.error_message}` : '识别失败'
    return pendingCount ? `${failure} · 仍有 ${pendingCount} 个候选待审核` : failure
  }

  return `${extractionTaskReviewStatusLabel(task, '识别中')} · ${task.candidate_node_count} 个知识点 · ${task.candidate_relation_count} 条关系`
}

</script>

<template>
  <section
    v-if="recentActivity.length || hasCourseContent || props.loadError"
    class="dashboard-bottom-section dashboard-content-section"
    aria-label="最近动态"
  >
    <AppMaterialCard
      class="dashboard-recent-activity-card"
      content-class="dashboard-recent-activity-card__content"
    >
      <section
        class="dashboard-library-panel"
        aria-labelledby="dashboard-activity-title"
      >
        <header class="dashboard-library-panel__header">
          <div class="dashboard-section-heading">
            <h3
              id="dashboard-activity-title"
              class="dashboard-section-title"
            >
              最近动态
            </h3>
            <span
              class="task-board-count"
              :aria-label="`${recentActivity.length} 条动态`"
            >{{ recentActivity.length }}</span>
          </div>
        </header>

        <ErrorState
          v-if="props.loadError"
          class="mt-3"
          title="近期工作加载失败"
          message="近期工作记录未能完整加载。"
          show-retry
          retry-label="重试"
          @retry="emit('retry')"
        />

        <div
          v-if="recentActivity.length"
          class="dashboard-library-list"
        >
          <div
            class="dashboard-activity-table-head"
            aria-hidden="true"
          >
            <span>时间</span>
            <span>类型</span>
            <span>内容</span>
          </div>
          <AnimatedList
            :items="recentActivity"
            :get-key="activityKey"
            :as="null"
          >
            <template #default="{ item }">
              <RouterLink
                class="dashboard-library-row dashboard-library-activity-row"
                :to="item.route"
                :title="`${item.title}：${item.meta}`"
              >
                <time
                  class="dashboard-library-activity-time"
                  :datetime="item.dateValue || undefined"
                >{{ item.timestamp || '—' }}</time>
                <span class="dashboard-library-activity-type">
                  <component
                    :is="item.icon"
                    aria-hidden="true"
                  />
                  <span>{{ item.category }}</span>
                </span>
                <span class="dashboard-library-row__copy dashboard-library-activity-copy">
                  <span class="dashboard-library-row__title">{{ item.title }}</span>
                  <span class="dashboard-library-row__meta">{{ item.meta }}</span>
                </span>
              </RouterLink>
            </template>
          </AnimatedList>
        </div>
        <p
          v-else-if="hasCourseContent && !props.loadError"
          class="mt-4 text-sm text-muted-foreground"
          role="status"
        >
          暂无近期工作记录。上传资料或处理候选后，最新活动会显示在这里。
        </p>
      </section>
    </AppMaterialCard>
  </section>
</template>
