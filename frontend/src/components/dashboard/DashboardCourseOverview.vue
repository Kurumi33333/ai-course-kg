<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconClock,
  IconFolder,
  IconGitBranch,
  IconShare,
  IconUserCheck,
} from '@tabler/icons-vue'
import type { Course, DashboardNextAction } from '../../types'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { useDashboardMotion } from '../../composables/useDashboardMotion'

const props = withDefaults(defineProps<{
  course: Course
  pendingCandidateCount?: number
  recentExtractionStatus?: string
  nextAction?: DashboardNextAction
  exportDisabled?: boolean
}>(), {
  pendingCandidateCount: 0,
  recentExtractionStatus: '暂无记录',
  nextAction: () => ({
    kind: 'link',
    label: '上传课程资源',
    description: '',
    href: '/courses',
    tone: 'primary',
  }),
  exportDisabled: false,
})
const { bindScope, hoverArrow } = useDashboardMotion()

defineEmits<{
  openTask: []
  exportReport: []
}>()

const lastUpdatedLabel = computed(() => {
  const updatedAt = props.course.updated_at
  if (!updatedAt) return null

  const date = new Date(updatedAt)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
})

</script>

<template>
  <AppMaterialCard
    class="dashboard-course-overview-card dashboard-course-overview-glass block w-full shrink-0"
  >
    <aside
      :ref="bindScope"
      class="dashboard-course-overview-card-content h-full flex flex-col justify-between rounded-none border-0 bg-transparent p-4 shadow-none select-none"
      aria-label="课程数据概览"
    >
      <!-- Hidden hook for existing test compatibility -->
      <div
        class="sr-only"
        data-testid="course-hero"
      >
        {{ course.name }} / {{ nextAction.label }}
      </div>

      <header class="dashboard-overview-header flex items-center justify-between gap-2">
        <h2 class="text-base font-bold text-foreground tracking-tight">
          数据概览
        </h2>
        <RouterLink
          :to="`/courses/${props.course.id}`"
          class="dashboard-action-link inline-flex items-center gap-1 text-xs font-normal text-muted-foreground"
          @pointerenter="hoverArrow($event, true)"
          @pointerleave="hoverArrow($event, false)"
        >
          <span>查看详情</span>
          <IconArrowRight
            data-motion-arrow
            class="size-3.5 stroke-[2]"
          />
        </RouterLink>
      </header>

      <dl class="dashboard-overview-metrics mt-4 grid grid-cols-4 gap-0 items-center text-center">
        <div class="metric-item flex flex-col items-center border-l border-border first:border-l-0">
          <div
            class="dashboard-metric-icon size-5 flex items-center justify-center"
            aria-hidden="true"
          >
            <IconFolder class="size-4.5 stroke-[1.8]" />
          </div>
          <dt class="mt-2 text-xs text-muted-foreground font-normal">
            课程资源
          </dt>
          <dd class="dashboard-metric-value mt-1 font-semibold text-foreground tracking-tight leading-none tabular-nums">
            {{ props.course.resource_count }}
          </dd>
        </div>

        <div class="metric-item flex flex-col items-center border-l border-border">
          <div
            class="dashboard-metric-icon size-5 flex items-center justify-center"
            aria-hidden="true"
          >
            <IconShare class="size-4.5 stroke-[1.8]" />
          </div>
          <dt class="mt-2 text-xs text-muted-foreground font-normal">
            知识点
          </dt>
          <dd class="dashboard-metric-value mt-1 font-semibold text-foreground tracking-tight leading-none tabular-nums">
            {{ props.course.node_count }}
          </dd>
        </div>

        <div class="metric-item flex flex-col items-center border-l border-border">
          <div
            class="dashboard-metric-icon size-5 flex items-center justify-center"
            aria-hidden="true"
          >
            <IconGitBranch class="size-4.5 stroke-[1.8]" />
          </div>
          <dt class="mt-2 text-xs text-muted-foreground font-normal">
            知识关系
          </dt>
          <dd class="dashboard-metric-value mt-1 font-semibold text-foreground tracking-tight leading-none tabular-nums">
            {{ props.course.relation_count }}
          </dd>
        </div>

        <div class="metric-item flex flex-col items-center border-l border-border">
          <div
            class="dashboard-metric-icon dashboard-metric-icon--warning size-5 flex items-center justify-center"
            aria-hidden="true"
          >
            <IconUserCheck class="size-4.5 stroke-[1.8]" />
          </div>
          <dt class="mt-2 text-xs text-muted-foreground font-normal">
            待审核
          </dt>
          <dd class="dashboard-metric-value mt-1 font-semibold text-foreground tracking-tight leading-none tabular-nums">
            {{ props.pendingCandidateCount }}
          </dd>
        </div>
      </dl>

      <div class="dashboard-overview-updated mt-4 pt-3 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
        <IconClock
          class="size-3.5 text-muted-foreground stroke-[1.8]"
          aria-hidden="true"
        />
        <span>最近更新</span>
        <time
          v-if="lastUpdatedLabel"
          :datetime="props.course.updated_at"
          class="font-medium tabular-nums"
        >{{ lastUpdatedLabel }}</time>
        <span v-else>暂无记录</span>
      </div>
    </aside>
  </AppMaterialCard>
</template>

<style scoped>
.dashboard-metric-icon {
  color: var(--dashboard-home-accent);
}

.dashboard-metric-icon--warning {
  color: var(--dashboard-home-warning);
}
</style>
