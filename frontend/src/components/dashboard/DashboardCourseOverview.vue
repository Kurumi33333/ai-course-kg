<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconBook2,
  IconChartBar,
  IconClock,
} from '@tabler/icons-vue'
import type { Course } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'

const props = defineProps<{
  course: Course
}>()
const { bindScope, hoverArrow } = useDashboardMotion()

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

const courseCreatedLabel = computed(() => {
  const createdAt = props.course.created_at
  if (!createdAt) return null

  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
})

const overviewMetrics = computed(() => [
  { label: '课程资源', value: props.course.resource_count },
  { label: '已确认知识点', value: props.course.node_count },
  { label: '知识关系', value: props.course.relation_count },
])

</script>

<template>
  <AppMaterialCard
    role="region"
    aria-label="课程摘要"
    class="dashboard-overview-card w-full shrink-0"
    content-class="dashboard-overview-card__content"
  >
    <div
      :ref="bindScope"
      class="dashboard-overview-card__body"
    >
      <header class="dashboard-overview-header flex items-center justify-between gap-2">
        <h2 class="dashboard-section-title text-base font-bold text-foreground tracking-tight">
          <IconChartBar
            class="dashboard-section-title-icon"
            aria-hidden="true"
          />
          课程概览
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

      <dl class="dashboard-overview-metrics">
        <div
          v-for="metric in overviewMetrics"
          :key="metric.label"
          class="dashboard-overview-metric"
        >
          <dt>{{ metric.label }}</dt>
          <dd>{{ metric.value }}</dd>
        </div>
      </dl>

      <div
        v-if="lastUpdatedLabel"
        class="dashboard-overview-updated mt-4 pt-3 border-t border-border flex items-center gap-2 text-xs text-muted-foreground"
      >
        <IconClock
          class="size-3.5 text-muted-foreground stroke-[1.8]"
          aria-hidden="true"
        />
        <span>最近更新</span>
        <time
          :datetime="props.course.updated_at"
          class="font-medium tabular-nums"
        >{{ lastUpdatedLabel }}</time>
      </div>

      <section
        v-if="props.course.code || courseCreatedLabel"
        class="dashboard-course-information"
        aria-labelledby="dashboard-course-information-title"
      >
        <h3
          id="dashboard-course-information-title"
          class="dashboard-section-title"
        >
          <IconBook2
            class="dashboard-section-title-icon"
            aria-hidden="true"
          />
          课程信息
        </h3>
        <dl>
          <div v-if="props.course.code">
            <dt>课程代码</dt>
            <dd>{{ props.course.code }}</dd>
          </div>
          <div v-if="courseCreatedLabel">
            <dt>创建时间</dt>
            <dd>{{ courseCreatedLabel }}</dd>
          </div>
        </dl>
      </section>
    </div>
  </AppMaterialCard>
</template>
