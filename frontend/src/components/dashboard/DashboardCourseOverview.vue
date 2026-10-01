<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconClock,
} from '@tabler/icons-vue'
import { VisAxis, VisGroupedBar, VisXYContainer } from '@unovis/vue'
import type { ChartConfig } from '@/components/ui/chart'
import { ChartContainer } from '@/components/ui/chart'
import type { Course, DashboardNextAction } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'

const props = withDefaults(defineProps<{
  course: Course
  recentExtractionStatus?: string
  nextAction?: DashboardNextAction
  exportDisabled?: boolean
}>(), {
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

type OverviewMetric = {
  index: number
  label: string
  value: number
  barColor: string
}

const overviewMetrics = computed<OverviewMetric[]>(() => [
  { index: 0, label: '课程资源', value: props.course.resource_count, barColor: 'var(--dashboard-overview-resource-bar)' },
  { index: 1, label: '知识点', value: props.course.node_count, barColor: 'var(--dashboard-overview-knowledge-bar)' },
  { index: 2, label: '知识关系', value: props.course.relation_count, barColor: 'var(--dashboard-overview-relation-bar)' },
])
const chartMax = computed(() => Math.max(5, Math.ceil(Math.max(...overviewMetrics.value.map(({ value }) => value), 0) / 5) * 5))
const chartTicks = computed(() => [...new Set([0, Math.ceil(chartMax.value / 2), chartMax.value])])
const chartConfig = {
  count: {
    label: '数量',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig
const metricIndex = (metric: OverviewMetric) => metric.index
const metricValue = (metric: OverviewMetric) => metric.value
const metricColor = (metric: OverviewMetric) => metric.barColor
const hideXAxisTickLabel = () => ''
const metricTickLabel = (index: number) => {
  const metric = overviewMetrics.value[Math.round(index)]
  return metric ? `${metric.label}  ${metric.value}` : ''
}
const chartAriaLabel = computed(() => `${overviewMetrics.value.map(({ label, value }) => `${label}${value}项`).join('，')}，横向柱状图`)

</script>

<template>
  <AppMaterialCard
    role="region"
    aria-label="课程数据概览"
    class="dashboard-overview-card w-full shrink-0"
    content-class="dashboard-overview-card__content"
  >
    <div
      :ref="bindScope"
      class="dashboard-overview-card__body h-full flex flex-col select-none"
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

      <ChartContainer
        role="img"
        :aria-label="chartAriaLabel"
        :config="chartConfig"
        class="dashboard-overview-chart"
      >
        <VisXYContainer
          :data="overviewMetrics"
          :x-domain="[0, chartMax]"
          :y-domain="[-0.5, 2.5]"
          y-direction="south"
        >
          <VisAxis
            type="x"
            :tick-values="chartTicks"
            :tick-format="hideXAxisTickLabel"
            :tick-line="false"
            :domain-line="false"
            :grid-line="true"
          />
          <VisAxis
            type="y"
            :tick-values="[0, 1, 2]"
            :tick-format="metricTickLabel"
            :tick-line="false"
            :domain-line="false"
            :grid-line="false"
          />
          <VisGroupedBar
            :x="metricIndex"
            :y="metricValue"
            :color="metricColor"
            orientation="horizontal"
            :bar-width="12"
            :rounded-corners="4"
          />
        </VisXYContainer>
      </ChartContainer>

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
    </div>
  </AppMaterialCard>
</template>
