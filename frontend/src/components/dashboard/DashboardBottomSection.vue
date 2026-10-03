<script setup lang="ts">
import { computed, type Component } from 'vue'
import { RouterLink } from 'vue-router'
import { IconChevronRight, IconClock, IconFileText } from '@tabler/icons-vue'
import type { Course, ExtractionTask, KnowledgeNode, Resource } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'
import { uiConfig } from '../../design/tokens'

const props = withDefaults(defineProps<{
  course?: Course | null
  resources?: Resource[]
  nodes?: KnowledgeNode[]
  tasks?: ExtractionTask[]
}>(), {
  course: null,
  resources: () => [],
  nodes: () => [],
  tasks: () => [],
})
const { bindScope, hoverArrow } = useDashboardMotion()

interface ContentItem {
  id: string | number
  title: string
  meta: string
  route: string
  icon: Component
}

interface ActivityItem extends ContentItem {
  dateValue: string
  timestamp: string
}

const recentResources = computed<ContentItem[]>(() => props.resources
  .slice(0, uiConfig.dashboardActivityLimit)
  .map((resource) => ({
    id: resource.id,
    title: resource.original_filename,
    meta: `${resource.file_type.toUpperCase()} · 上传 ${formatDate(resource.created_at)}`,
    route: props.course?.id ? `/courses/${props.course.id}/resources` : '/courses',
    icon: IconFileText,
  })))

const recentKnowledge = computed(() => props.nodes.slice(0, uiConfig.dashboardActivityLimit).map((node) => ({
  id: node.id,
  title: node.name,
  meta: `${node.type}${node.chapter ? ` · ${node.chapter}` : ''} · 更新 ${formatDate(node.updated_at || node.created_at)}`,
  route: `/nodes/${node.id}`,
})))

const recentActivity = computed<ActivityItem[]>(() => {
  const resourceEvents: ActivityItem[] = props.resources.map((resource) => ({
    id: `resource-${resource.id}`,
    title: '上传资料',
    meta: resource.original_filename,
    route: props.course?.id ? `/courses/${props.course.id}/resources` : '/courses',
    icon: IconFileText,
    dateValue: resource.created_at,
    timestamp: formatTimestamp(resource.created_at),
  }))
  const nodeEvents: ActivityItem[] = props.nodes.map((node) => ({
    id: `node-${node.id}`,
    title: '新增知识点',
    meta: node.name,
    route: `/nodes/${node.id}`,
    icon: IconFileText,
    dateValue: node.created_at || node.updated_at || '',
    timestamp: formatTimestamp(node.created_at || node.updated_at),
  }))
  const taskEvents: ActivityItem[] = props.tasks.map((task) => ({
    id: `task-${task.id}`,
    title: `抽取任务 #${task.id} · ${taskStatusLabel(task)}`,
    meta: `${task.candidate_node_count} 个知识点 · ${task.candidate_relation_count} 条关系`,
    route: `/courses/${task.course_id}/extraction`,
    icon: IconClock,
    dateValue: task.created_at || '',
    timestamp: formatTimestamp(task.created_at),
  }))

  return [...resourceEvents, ...nodeEvents, ...taskEvents]
    .sort((left, right) => toTime(right.dateValue) - toTime(left.dateValue))
    .slice(0, uiConfig.dashboardActivityLimit)
})

function taskStatusLabel(task: ExtractionTask) {
  if (task.pending_candidate_node_count || task.pending_candidate_relation_count) return '待审核'
  if (task.status === 'running') return '识别中'
  if (task.status === 'pending') return '排队中'
  if (task.status === 'failed') return '失败'
  if (task.status === 'completed') return '已完成'
  return '处理中'
}

function toTime(value: string) {
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

function formatDate(value?: string) {
  if (!value) return '日期未知'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '日期未知'

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
  }).format(date)
}

function formatTimestamp(value?: string) {
  if (!value) return '时间未知'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '时间未知'

  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
}
</script>

<template>
  <section
    :ref="bindScope"
    class="dashboard-bottom-section dashboard-content-section"
    aria-label="课程内容"
  >
    <div class="dashboard-library-grid">
      <section
        class="dashboard-library-panel"
        aria-labelledby="dashboard-resources-title"
      >
        <header class="dashboard-library-panel__header">
          <h3 id="dashboard-resources-title">
            最近资料
          </h3>
          <RouterLink
            class="dashboard-library-more"
            :to="course?.id ? `/courses/${course.id}/resources` : '/courses'"
            @pointerenter="hoverArrow($event, true)"
            @pointerleave="hoverArrow($event, false)"
          >
            查看全部
            <IconChevronRight data-motion-arrow />
          </RouterLink>
        </header>

        <div
          v-if="recentResources.length"
          class="dashboard-library-list"
        >
          <RouterLink
            v-for="item in recentResources"
            :key="item.id"
            class="dashboard-library-row"
            :to="item.route"
            @pointerenter="hoverArrow($event, true)"
            @pointerleave="hoverArrow($event, false)"
          >
            <span
              class="dashboard-library-row__icon"
              aria-hidden="true"
            >
              <component :is="item.icon" />
            </span>
            <span class="dashboard-library-row__copy">
              <span class="dashboard-library-row__title">{{ item.title }}</span>
              <span class="dashboard-library-row__meta">{{ item.meta }}</span>
            </span>
            <IconChevronRight
              class="dashboard-library-row__arrow"
              data-motion-arrow
            />
          </RouterLink>
        </div>
        <p
          v-else
          class="dashboard-library-empty"
          role="status"
        >
          {{ course?.resource_count ? '资料列表暂时未能读取。' : '上传第一份资料后，课程内容会显示在这里。' }}
        </p>
      </section>

      <div class="dashboard-library-secondary-grid">
        <section
          class="dashboard-library-panel"
          aria-labelledby="dashboard-knowledge-title"
        >
          <header class="dashboard-library-panel__header">
            <h3 id="dashboard-knowledge-title">
              近期知识点
            </h3>
            <RouterLink
              class="dashboard-library-more"
              :to="course?.id ? `/courses/${course.id}/graph` : '/courses'"
            >
              打开图谱
              <IconChevronRight />
            </RouterLink>
          </header>

          <div
            v-if="recentKnowledge.length"
            class="dashboard-library-list"
          >
            <RouterLink
              v-for="item in recentKnowledge"
              :key="item.id"
              class="dashboard-library-row"
              :to="item.route"
            >
              <span
                class="dashboard-library-row__icon"
                aria-hidden="true"
              >
                <IconFileText />
              </span>
              <span class="dashboard-library-row__copy">
                <span class="dashboard-library-row__title">{{ item.title }}</span>
                <span class="dashboard-library-row__meta">{{ item.meta }}</span>
              </span>
              <IconChevronRight class="dashboard-library-row__arrow" />
            </RouterLink>
          </div>
          <p
            v-else
            class="dashboard-library-empty"
            role="status"
          >
            通过审核的知识点会显示在这里。
          </p>
        </section>

        <section
          class="dashboard-library-panel"
          aria-labelledby="dashboard-activity-title"
        >
          <header class="dashboard-library-panel__header">
            <h3 id="dashboard-activity-title">
              最近动态
            </h3>
            <RouterLink
              class="dashboard-library-more"
              :to="course?.id ? `/courses/${course.id}/extraction` : '/courses'"
            >
              查看任务
              <IconChevronRight />
            </RouterLink>
          </header>

          <div
            v-if="recentActivity.length"
            class="dashboard-library-list"
          >
            <RouterLink
              v-for="item in recentActivity"
              :key="item.id"
              class="dashboard-library-row dashboard-library-activity-row"
              :to="item.route"
              :title="`${item.title}：${item.meta}`"
            >
              <span
                class="dashboard-library-row__icon"
                aria-hidden="true"
              >
                <component :is="item.icon" />
              </span>
              <span class="dashboard-library-row__copy">
                <span class="dashboard-library-row__title">{{ item.title }}</span>
                <span class="dashboard-library-row__meta">{{ item.meta }}</span>
              </span>
              <time
                class="dashboard-library-activity-time"
                :datetime="item.dateValue || undefined"
              >{{ item.timestamp }}</time>
            </RouterLink>
          </div>
          <p
            v-else
            class="dashboard-library-empty"
            role="status"
          >
            上传资料或开始抽取后，近期动态会显示在这里。
          </p>
        </section>
      </div>
    </div>
  </section>
</template>
