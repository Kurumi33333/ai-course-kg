<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowRight,
  ChartBar,
  FileText,
  GitGraph,
  Link,
} from '@/components/icons/lucide-motion-adapter'
import type { Course } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import CountUp from '../motion/CountUp.vue'
import { courseRoutes } from '@/lib/routes'

const props = defineProps<{
  course: Course
}>()
const { bindScope, hoverArrow } = useDashboardMotion()

const overviewMetrics = computed(() => [
  { label: '课程资源', value: props.course.resource_count, unit: '个', icon: FileText, tone: 'resource' },
  { label: '知识点', value: props.course.node_count, unit: '个', icon: GitGraph, tone: 'knowledge' },
  { label: '知识关系', value: props.course.relation_count, unit: '条', icon: Link, tone: 'relation' },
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
          <ChartBar
            class="dashboard-section-title-icon"
            aria-hidden="true"
          />
          课程概览
        </h2>
        <RouterLink
          :to="courseRoutes.detail(props.course.id)"
          class="dashboard-action-link inline-flex items-center gap-1 text-xs font-normal text-muted-foreground"
          @pointerenter="hoverArrow($event, true)"
          @pointerleave="hoverArrow($event, false)"
        >
          <span>查看详情</span>
          <ArrowRight
            data-motion-arrow
            class="size-3.5 stroke-[2]"
          />
        </RouterLink>
      </header>

      <div class="dashboard-overview-metrics">
        <div
          v-for="metric in overviewMetrics"
          :key="metric.label"
          class="dashboard-overview-metric"
          :data-tone="metric.tone"
        >
          <span
            class="dashboard-overview-metric__icon"
            aria-hidden="true"
          >
            <component :is="metric.icon" />
          </span>
          <dl class="dashboard-overview-metric__copy">
            <dt>{{ metric.label }}</dt>
            <dd>
              <CountUp
                :to="metric.value"
                :duration="0.7"
                aria-hidden="true"
              />
              <span class="sr-only">{{ metric.value }}</span>
              <small>{{ metric.unit }}</small>
            </dd>
          </dl>
        </div>
      </div>
    </div>
  </AppMaterialCard>
</template>
