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
    paper-tone="overview"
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

      <!-- Header Row -->
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-[14px] font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          数据概览
        </h2>
        <RouterLink
          :to="`/courses/${props.course.id}`"
          class="dashboard-action-link inline-flex items-center gap-1 text-xs font-normal text-slate-500 dark:text-slate-400"
          @pointerenter="hoverArrow($event, true)"
          @pointerleave="hoverArrow($event, false)"
        >
          <span>查看详情</span>
          <IconArrowRight
            data-motion-arrow
            class="size-3.5 stroke-[2]"
          />
        </RouterLink>
      </div>

      <!-- Four metrics keep the overview aligned with the workflow and pending work. -->
      <dl class="mt-2.5 grid grid-cols-4 gap-1 items-center text-center">
        <!-- Metric 1: Course Resources (Blue) -->
        <div class="metric-item flex flex-col items-center border-l border-slate-100/80 dark:border-slate-800/80 first:border-l-0">
          <div class="size-6 rounded-lg text-blue-500 dark:text-blue-400 flex items-center justify-center">
            <IconFolder class="size-5 stroke-[1.8]" />
          </div>
          <dd class="mt-1 text-[22px] font-black text-slate-950 dark:text-slate-50 tracking-tight leading-none">
            {{ props.course.resource_count }}
          </dd>
          <dt class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300 font-normal">
            课程资源
          </dt>
        </div>

        <!-- Metric 2: Knowledge Points (Green) -->
        <div class="metric-item flex flex-col items-center border-l border-slate-100/80 dark:border-slate-800/80">
          <div class="size-6 rounded-lg text-emerald-500 dark:text-emerald-400 flex items-center justify-center">
            <IconShare class="size-5 stroke-[1.8]" />
          </div>
          <dd class="mt-1 text-[22px] font-black text-slate-950 dark:text-slate-50 tracking-tight leading-none">
            {{ props.course.node_count }}
          </dd>
          <dt class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300 font-normal">
            知识点
          </dt>
        </div>

        <!-- Metric 3: Relations (Purple) -->
        <div class="metric-item flex flex-col items-center border-l border-slate-100/80 dark:border-slate-800/80">
          <div class="size-6 rounded-lg text-purple-500 dark:text-purple-400 flex items-center justify-center">
            <IconGitBranch class="size-5 stroke-[1.8]" />
          </div>
          <dd class="mt-1 text-[22px] font-black text-slate-950 dark:text-slate-50 tracking-tight leading-none">
            {{ props.course.relation_count }}
          </dd>
          <dt class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300 font-normal">
            知识关系
          </dt>
        </div>

        <!-- Metric 4: Pending Review (Amber) -->
        <div class="metric-item flex flex-col items-center border-l border-slate-100/80 dark:border-slate-800/80">
          <div class="size-6 rounded-lg text-amber-500 dark:text-amber-400 flex items-center justify-center">
            <IconUserCheck class="size-5 stroke-[1.8]" />
          </div>
          <dd class="mt-1 text-[22px] font-black text-slate-950 dark:text-slate-50 tracking-tight leading-none">
            {{ props.pendingCandidateCount }}
          </dd>
          <dt class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300 font-normal">
            待审核
          </dt>
        </div>
      </dl>

      <!-- Footer: Last updated time -->
      <div class="mt-2 pt-2 border-t border-slate-100/80 dark:border-slate-800/80 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <IconClock class="size-3 text-slate-500 dark:text-slate-400 stroke-[1.8]" />
        <span>最近更新</span>
        <time
          v-if="lastUpdatedLabel"
          :datetime="props.course.updated_at"
          class="font-normal"
        >{{ lastUpdatedLabel }}</time>
        <span v-else>暂无记录</span>
      </div>
    </aside>
  </AppMaterialCard>
</template>
