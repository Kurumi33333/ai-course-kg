<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowUpRight,
  IconClock,
  IconDownload,
  IconFileText,
  IconFolder,
  IconGitBranch,
  IconNetwork,
  IconSparkles,
} from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import { vSmoothCorner } from '../../directives/smoothCorner'
import type { Course, DashboardNextAction } from '../../types'

const props = defineProps<{
  course: Course
  pendingCandidateCount: number
  recentExtractionStatus: string
  nextAction: DashboardNextAction
  exportDisabled?: boolean
}>()

const emit = defineEmits<{
  openTask: []
  exportReport: []
}>()

const lastUpdatedLabel = computed(() => {
  const updatedAt = props.course.updated_at
  if (!updatedAt) return '暂无记录'

  const date = new Date(updatedAt)
  if (Number.isNaN(date.getTime())) return '暂无记录'

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
})

const actionHeading = computed(() => props.nextAction.label === '上传第一份资源'
  ? '上传课程资源'
  : props.nextAction.label)
const actionDescription = computed(() => props.nextAction.label === '上传第一份资源'
  ? '从 PDF / DOCX / TXT 开始，自动抽取实体与关系，构建知识图谱。'
  : props.nextAction.description)
const actionButtonLabel = computed(() => props.nextAction.label === '上传第一份资源'
  ? '上传资源'
  : props.nextAction.label)
const isEmptyCourse = computed(() => (
  props.course.resource_count === 0
  && props.course.node_count === 0
  && props.course.relation_count === 0
))
</script>

<template>
  <div
    v-smooth-corner
    class="relative overflow-hidden rounded-xl border border-border/80 bg-card p-5 md:p-6 shadow-2xs bg-dot-grid-subtle"
  >
    <!-- Header Section: Course Meta & Action Group -->
    <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div class="space-y-2 min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2.5">
          <div class="flex size-8.5 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <IconSparkles class="size-4.5" />
          </div>
          <h2
            id="dashboard-course-overview-title"
            class="text-xl md:text-2xl font-bold tracking-tight text-foreground truncate"
          >
            {{ props.course.name }}
          </h2>
          <span class="inline-flex items-center rounded-full border border-border/70 bg-muted/60 px-2.5 py-0.5 text-xs font-mono font-medium text-muted-foreground">
            {{ props.course.code || '课程空间' }}
          </span>
          <span
            v-if="isEmptyCourse"
            class="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
          >
            未初始化
          </span>
        </div>
        <p class="text-xs md:text-sm text-muted-foreground max-w-3xl leading-relaxed">
          {{ props.course.description || '从课程资料开始，逐步构建可靠、结构化、可追溯的领域知识图谱。' }}
        </p>
      </div>

      <!-- Action Group -->
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <Button
          v-if="props.nextAction.kind === 'task'"
          size="sm"
          class="rounded-lg shadow-2xs gap-1.5"
          @click="emit('openTask')"
        >
          <IconFileText class="size-3.5" />
          <span>{{ actionButtonLabel }}</span>
        </Button>
        <Button
          v-else-if="props.nextAction.kind === 'link'"
          as-child
          size="sm"
          class="rounded-lg shadow-2xs gap-1.5"
        >
          <RouterLink :to="props.nextAction.href || `/courses/${props.course.id}`">
            <IconFileText
              v-if="props.nextAction.href?.includes('resources')"
              class="size-3.5"
            />
            <IconSparkles
              v-else-if="props.nextAction.href?.includes('review')"
              class="size-3.5"
            />
            <IconNetwork
              v-else
              class="size-3.5"
            />
            <span>{{ actionButtonLabel }}</span>
          </RouterLink>
        </Button>

        <Button
          variant="outline"
          size="sm"
          class="rounded-lg shadow-2xs gap-1.5"
          :disabled="exportDisabled"
          @click="emit('exportReport')"
        >
          <IconDownload class="size-3.5" />
          <span>导出报告</span>
        </Button>
      </div>
    </div>

    <!-- Metrics Strip -->
    <div class="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
      <div class="flex items-center gap-3 rounded-lg border border-border/60 bg-card/80 backdrop-blur-xs p-3 transition-colors hover:bg-muted/30 shadow-2xs">
        <div class="flex size-8.5 shrink-0 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <IconFolder class="size-4.5" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-xl font-bold tracking-tight text-foreground font-mono">
            {{ props.course.resource_count }}
          </div>
          <div class="text-xs text-muted-foreground font-medium">
            课程资源
          </div>
        </div>
      </div>

      <div class="flex items-center gap-3 rounded-lg border border-border/60 bg-card/80 backdrop-blur-xs p-3 transition-colors hover:bg-muted/30 shadow-2xs">
        <div class="flex size-8.5 shrink-0 items-center justify-center rounded-lg border border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400">
          <IconSparkles class="size-4.5" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-xl font-bold tracking-tight text-foreground font-mono">
            {{ props.course.node_count }}
          </div>
          <div class="text-xs text-muted-foreground font-medium">
            知识点
          </div>
        </div>
      </div>

      <div class="flex items-center gap-3 rounded-lg border border-border/60 bg-card/80 backdrop-blur-xs p-3 transition-colors hover:bg-muted/30 shadow-2xs">
        <div class="flex size-8.5 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <IconGitBranch class="size-4.5" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-xl font-bold tracking-tight text-foreground font-mono">
            {{ props.course.relation_count }}
          </div>
          <div class="text-xs text-muted-foreground font-medium">
            知识关系
          </div>
        </div>
      </div>

      <div class="flex items-center gap-3 rounded-lg border border-border/60 bg-card/80 backdrop-blur-xs p-3 transition-colors hover:bg-muted/30 shadow-2xs">
        <div class="flex size-8.5 shrink-0 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
          <IconClock class="size-4.5" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-xs font-semibold tracking-tight text-foreground truncate font-mono">
            {{ lastUpdatedLabel }}
          </div>
          <div class="text-xs text-muted-foreground font-medium">
            最近更新
          </div>
        </div>
      </div>
    </div>

    <!-- Next Action Guide Banner -->
    <div class="mt-4 flex flex-col gap-3 rounded-lg border border-border/70 bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3 min-w-0">
        <div class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <IconFileText class="size-4" />
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-foreground uppercase tracking-wider">建议下一步</span>
            <span class="text-xs text-muted-foreground">·</span>
            <span class="text-xs font-medium text-foreground truncate">{{ actionHeading }}</span>
          </div>
          <p class="text-xs text-muted-foreground truncate">
            {{ actionDescription }}
          </p>
        </div>
      </div>

      <Button
        v-if="props.nextAction.kind === 'task'"
        variant="secondary"
        size="sm"
        class="rounded-lg shadow-2xs shrink-0 self-start sm:self-auto gap-1 text-xs"
        @click="emit('openTask')"
      >
        <span>立即执行</span>
        <IconArrowUpRight class="size-3.5" />
      </Button>
      <Button
        v-else
        as-child
        variant="secondary"
        size="sm"
        class="rounded-lg shadow-2xs shrink-0 self-start sm:self-auto gap-1 text-xs"
      >
        <RouterLink :to="props.nextAction.href || `/courses/${props.course.id}`">
          <span>前往操作</span>
          <IconArrowUpRight class="size-3.5" />
        </RouterLink>
      </Button>
    </div>
  </div>
</template>

