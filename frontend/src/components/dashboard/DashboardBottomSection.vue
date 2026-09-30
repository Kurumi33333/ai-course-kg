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
  tone: 'accent' | 'amber'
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
    tone: 'accent' as const,
  }))

  const taskItems = props.tasks.slice(0, 2).map((task) => ({
    id: `task-${task.id}`,
    title: `抽取任务 #${task.id}`,
    meta: `${task.candidate_node_count} 个知识点 · ${task.candidate_relation_count} 个关系 · ${taskState(task)}`,
    route: courseId ? `/courses/${courseId}/extraction` : '/courses',
    tone: 'amber' as const,
  }))

  return [...nodeItems, ...taskItems].slice(0, 4)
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
            class="text-[13px] font-bold text-foreground tracking-tight"
          >
            最近动态
          </h2>
          <p class="mt-1 text-[10.5px] text-muted-foreground">
            课程资源、抽取任务与知识点
          </p>
        </div>
        <RouterLink
          v-if="course?.id"
          class="dashboard-action-link inline-flex items-center gap-0.5 text-[11px] text-muted-foreground"
          :to="`/courses/${course.id}/graph`"
          @pointerenter="hoverArrow($event, true)"
          @pointerleave="hoverArrow($event, false)"
        >
          查看图谱
          <IconChevronRight
            data-motion-arrow
            class="size-3.5 stroke-[2]"
          />
        </RouterLink>
      </header>

      <div
        v-if="!recentActivities.length"
        class="dashboard-activity-empty"
      >
        <div
          class="dashboard-activity-empty__icon"
          aria-hidden="true"
        >
          <IconFileText class="size-4 stroke-[1.8]" />
        </div>
        <div class="min-w-0 flex-1">
          <h3>还没有动态</h3>
          <p>上传课程资料后，知识点和抽取任务会出现在这里。</p>
        </div>
        <RouterLink
          class="dashboard-action-link dashboard-activity-empty__link"
          :to="course?.id ? `/courses/${course.id}/resources` : '/courses'"
        >
          前往课程资料
          <IconChevronRight class="size-3.5" />
        </RouterLink>
      </div>
      <div
        v-else
        class="dashboard-activity-feed__list grid grid-cols-1 sm:grid-cols-2 gap-x-5 mt-3"
      >
        <RouterLink
          v-for="(item, index) in recentActivities"
          :key="item.id"
          :to="item.route"
          :data-last-row="index >= recentActivityLastRowStart ? 'true' : undefined"
          class="activity-row group flex min-w-0 items-center gap-2.5 border-b py-2.5 first:pt-0 last:border-b-0"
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
            <h3 class="text-xs font-semibold text-foreground tracking-tight truncate">
              {{ item.title }}
            </h3>
            <p class="text-[10.5px] text-muted-foreground truncate">
              {{ item.meta }}
            </p>
          </div>
          <IconChevronRight
            data-motion-arrow
            class="size-3.5 text-muted-foreground/60"
          />
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.activity-row {
  outline: none;
  border-bottom-color: var(--dashboard-home-border-soft);
}
.activity-row:focus-visible {
  box-shadow: var(--dashboard-glass-focus-ring);
}

.dashboard-activity-empty {
  display: flex;
  min-height: 100px;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 16px;
  padding-block: 18px;
  border-top: 1px solid var(--dashboard-paper-edge);
  color: var(--dashboard-home-foreground);
}

.dashboard-activity-empty__icon {
  display: grid;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  place-items: center;
  border: 1px solid var(--dashboard-paper-edge);
  border-radius: var(--kg-apple-radius-control);
  background: var(--dashboard-paper-note);
}

.dashboard-activity-empty h3 {
  font-size: var(--type-body-sm);
  font-weight: var(--swiss-weight-semibold);
}

.dashboard-activity-empty p {
  margin-top: 3px;
  color: var(--dashboard-home-muted);
  font-size: var(--type-caption);
}

.dashboard-activity-empty__link {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--dashboard-home-accent);
  font-size: var(--type-caption);
  white-space: nowrap;
}

.dashboard-activity-empty__link:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 3px;
}

@media (min-width: 640px) {
  .dashboard-activity-feed__list .activity-row[data-last-row='true'] {
    border-bottom: 0;
  }
}

.activity-row__icon[data-tone='accent'] {
  color: var(--dashboard-home-accent);
  background: color-mix(in srgb, var(--dashboard-home-accent) 10%, transparent);
}

.activity-row__icon[data-tone='amber'] {
  color: var(--dashboard-home-warning);
  background: color-mix(in srgb, var(--dashboard-home-warning) 12%, transparent);
}

</style>
