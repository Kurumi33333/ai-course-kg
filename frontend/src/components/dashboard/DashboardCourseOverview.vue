<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight } from '@/components/icons/lucide-motion-adapter'
import type { Course } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import CountUp from '../motion/CountUp.vue'
import { courseRoutes } from '@/lib/routes'

const props = withDefaults(defineProps<{
  course: Course
  pendingCount?: number
  canReview?: boolean
}>(), {
  pendingCount: 0,
  canReview: false,
})
const { bindScope, hoverArrow } = useDashboardMotion()

const overviewMetrics = computed(() => [
  { label: '课程资源', value: props.course.resource_count, unit: '个', tone: 'resource' },
  { label: '知识点', value: props.course.node_count, unit: '个', tone: 'knowledge' },
  { label: '知识关系', value: props.course.relation_count, unit: '条', tone: 'relation' },
])
const reviewLink = computed(() => (
  props.canReview && props.pendingCount > 0 ? courseRoutes.review(props.course.id) : null
))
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
      class="dashboard-status-strip"
    >
      <component
        :is="reviewLink ? RouterLink : 'div'"
        :to="reviewLink ?? undefined"
        class="dashboard-status-pending"
        :data-actionable="reviewLink ? 'true' : undefined"
        @pointerenter="reviewLink && hoverArrow($event, true)"
        @pointerleave="reviewLink && hoverArrow($event, false)"
      >
        <strong class="dashboard-status-pending__value">
          <CountUp
            :to="props.pendingCount"
            :duration="0.7"
            aria-hidden="true"
          />
          <span class="sr-only">{{ props.pendingCount }}</span>
        </strong>
        <span class="dashboard-status-pending__label">待审核候选</span>
        <ArrowRight
          v-if="reviewLink"
          data-motion-arrow
          class="dashboard-status-pending__arrow"
          aria-hidden="true"
        />
      </component>

      <dl class="dashboard-overview-metrics">
        <div
          v-for="metric in overviewMetrics"
          :key="metric.label"
          class="dashboard-overview-metric"
          :data-tone="metric.tone"
        >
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
        </div>
      </dl>

      <RouterLink
        :to="courseRoutes.detail(props.course.id)"
        class="dashboard-status-detail"
        @pointerenter="hoverArrow($event, true)"
        @pointerleave="hoverArrow($event, false)"
      >
        <span>课程详情</span>
        <ArrowRight
          data-motion-arrow
          class="size-3.5 stroke-[2]"
          aria-hidden="true"
        />
      </RouterLink>
    </div>
  </AppMaterialCard>
</template>
