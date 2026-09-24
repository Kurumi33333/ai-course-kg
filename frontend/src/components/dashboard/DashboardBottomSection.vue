<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { IconChevronRight, IconFileText } from '@tabler/icons-vue'
import type { Course, ExtractionTask, GraphNode } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'

const props = withDefaults(defineProps<{
  course?: Course | null
  nodes?: GraphNode[]
  tasks?: ExtractionTask[]
}>(), {
  course: null,
  nodes: () => [],
  tasks: () => [],
})
const { bindScope, hoverArrow } = useDashboardMotion()

interface ActivityItem {
  id: string | number
  title: string
  meta: string
  route: string
  tone: 'blue' | 'amber' | 'purple'
}

function taskState(task: ExtractionTask) {
  if (task.pending_candidate_node_count || task.pending_candidate_relation_count) return '待审核'
  if (task.status === 'running') return '抽取中'
  if (task.status === 'pending') return '排队中'
  if (task.status === 'failed') return '失败'
  return '已完成'
}

const recentActivities = computed<ActivityItem[]>(() => {
  const courseId = props.course?.id
  const nodeItems = props.nodes.slice(0, 3).map((node, index) => ({
    id: `node-${node.id}`,
    title: `${node.label} ${node.chapter || ''}`.trim(),
    meta: index === 0 ? '最近确认 · 知识点' : '课程知识点',
    route: `/nodes/${node.node_id}`,
    tone: 'blue' as const,
  }))

  const taskItems = props.tasks.slice(0, 2).map((task) => ({
    id: `task-${task.id}`,
    title: `抽取任务 #${task.id}`,
    meta: `${task.candidate_node_count} 个知识点 · ${task.candidate_relation_count} 个关系 · ${taskState(task)}`,
    route: courseId ? `/courses/${courseId}/extraction` : '/courses',
    tone: 'amber' as const,
  }))

  const courseItem = props.course ? {
    id: `course-${props.course.id}`,
    title: '数据结构 课程更新',
    meta: '课程更新 · 知识图谱',
    route: courseId ? `/courses/${courseId}/graph` : '/courses',
    tone: 'purple' as const,
  } : null

  const fallbackItems: ActivityItem[] = [
    {
      id: 'demo-1',
      title: '人工智能 第一章',
      meta: '课程资源 · 最近更新',
      route: courseId ? `/courses/${courseId}/resources` : '/courses',
      tone: 'blue',
    },
    {
      id: 'demo-2',
      title: '抽取任务 #1',
      meta: '抽取任务 · 待审核',
      route: courseId ? `/courses/${courseId}/extraction` : '/courses',
      tone: 'amber',
    },
    {
      id: 'demo-3',
      title: '数据结构 课程更新',
      meta: '知识图谱 · 课程更新',
      route: courseId ? `/courses/${courseId}/graph` : '/courses',
      tone: 'purple',
    },
  ]

  const items = [...nodeItems, ...taskItems, ...(courseItem ? [courseItem] : [])]
  return items.length > 0 ? items.slice(0, 4) : fallbackItems
})

const recentActivityLastRowStart = computed(() => {
  const count = recentActivities.value.length
  return Math.max(count - (count % 2 === 0 ? 2 : 1), 0)
})
</script>

<template>
  <div
    :ref="bindScope"
    class="dashboard-bottom-section relative z-10 mt-3.5 w-full select-none"
  >
    <!-- One open activity stream replaces the duplicated bottom and rail lists. -->
    <section
      class="dashboard-activity-feed min-w-0"
      aria-labelledby="recent-activity-title"
    >
      <header class="dashboard-activity-feed__header flex items-center justify-between gap-3">
        <div>
          <h2
            id="recent-activity-title"
            class="text-[13px] font-bold text-slate-800 dark:text-slate-100 tracking-tight"
          >
            最近动态
          </h2>
          <p class="mt-1 text-[10.5px] text-slate-400">
            课程资源、抽取任务与知识点
          </p>
        </div>
        <RouterLink
          v-if="course?.id"
          class="dashboard-action-link inline-flex items-center gap-0.5 text-[11px] text-slate-400"
          :to="`/courses/${course.id}/graph`"
          @pointerenter="hoverArrow($event, true)"
          @pointerleave="hoverArrow($event, false)"
        >
          查看全部
          <IconChevronRight
            data-motion-arrow
            class="size-3.5 stroke-[2]"
          />
        </RouterLink>
      </header>

      <div class="dashboard-activity-feed__list grid grid-cols-1 sm:grid-cols-2 gap-x-5 mt-3">
        <RouterLink
          v-for="(item, index) in recentActivities"
          :key="item.id"
          :to="item.route"
          :data-last-row="index >= recentActivityLastRowStart ? 'true' : undefined"
          class="activity-row group flex min-w-0 items-center gap-2.5 border-b border-black/[0.06] py-2.5 first:pt-0 last:border-b-0 dark:border-white/[0.08]"
          @pointerenter="hoverArrow($event, true)"
          @pointerleave="hoverArrow($event, false)"
        >
          <div
            class="activity-row__icon size-7 rounded-lg flex items-center justify-center shrink-0"
            :data-tone="item.tone"
          >
            <IconFileText class="size-3.5 stroke-[1.8]" />
          </div>
          <div class="min-w-0 flex-1">
            <h3 class="text-xs font-semibold text-slate-800 dark:text-slate-200 tracking-tight truncate">
              {{ item.title }}
            </h3>
            <p class="text-[10.5px] text-slate-400 truncate">
              {{ item.meta }}
            </p>
          </div>
          <IconChevronRight
            data-motion-arrow
            class="size-3.5 text-slate-300 dark:text-slate-600"
          />
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.activity-row {
  outline: none;
}
.activity-row:focus-visible {
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.4);
}

@media (min-width: 640px) {
  .dashboard-activity-feed__list .activity-row[data-last-row='true'] {
    border-bottom: 0;
  }
}

.activity-row__icon[data-tone='blue'] {
  color: rgb(37 99 235);
  background: rgb(59 130 246 / 10%);
}

.activity-row__icon[data-tone='amber'] {
  color: rgb(217 119 6);
  background: rgb(245 158 11 / 12%);
}

.activity-row__icon[data-tone='purple'] {
  color: rgb(147 51 234);
  background: rgb(168 85 247 / 10%);
}

</style>
