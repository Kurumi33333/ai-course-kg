<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import AppIcon from '../primitives/AppIcon.vue'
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
</script>

<template>
  <section
    class="dashboard-course-focus"
    aria-labelledby="dashboard-course-overview-title"
  >
    <header class="dashboard-course-heading">
      <div class="dashboard-course-focus-copy">
        <h2
          id="dashboard-course-overview-title"
          class="dashboard-course-focus-title"
        >
          {{ props.course.name }}
        </h2>
        <p class="dashboard-course-focus-description">
          {{ props.course.description || '从课程资料开始，逐步构建可靠、可追溯的知识图谱。' }}
        </p>
        <span class="dashboard-course-focus-code">
          {{ props.course.code || '课程空间' }}
        </span>
      </div>

      <Button
        variant="outline"
        :disabled="props.exportDisabled"
        @click="emit('exportReport')"
      >
        <AppIcon
          name="download"
          data-icon="inline-start"
        />
        导出报告
      </Button>
    </header>

    <div
      class="dashboard-course-action"
      :data-tone="props.nextAction.tone"
    >
      <div class="dashboard-course-action-copy">
        <h3>{{ props.nextAction.label }}</h3>
        <p>{{ props.nextAction.description }}</p>
      </div>

      <dl class="dashboard-course-focus-meta">
        <div>
          <dt>待审核</dt>
          <dd>{{ props.pendingCandidateCount }}</dd>
        </div>
        <div>
          <dt>最近更新</dt>
          <dd>{{ lastUpdatedLabel }}</dd>
        </div>
        <div>
          <dt>抽取状态</dt>
          <dd>{{ props.recentExtractionStatus }}</dd>
        </div>
      </dl>

      <Button
        v-if="props.nextAction.kind === 'task'"
        class="dashboard-course-focus-action"
        @click="emit('openTask')"
      >
        <AppIcon
          name="extraction"
          data-icon="inline-start"
        />
        {{ props.nextAction.label }}
      </Button>
      <Button
        v-else
        as-child
        class="dashboard-course-focus-action"
      >
        <RouterLink :to="props.nextAction.href || `/courses/${props.course.id}`">
          {{ props.nextAction.label }}
          <AppIcon
            name="arrowUpRight"
            data-icon="inline-end"
          />
        </RouterLink>
      </Button>
    </div>
  </section>
</template>
