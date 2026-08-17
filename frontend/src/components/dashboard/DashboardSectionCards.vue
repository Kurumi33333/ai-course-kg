<script setup lang="ts">
import { computed } from 'vue'
import {
  IconCheck,
  IconFileText,
  IconNetwork,
  IconShieldCheck,
  IconSparkles,
} from '@tabler/icons-vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
import type { DashboardMetricItem } from '../../types'

const props = defineProps<{
  items: DashboardMetricItem[]
  extractionStatus?: string
}>()

const ariaLabel = `当前课程统计，共 ${props.items.length} 项`

const metricByLabel = computed(() => new Map(props.items.map((item) => [item.label, item])))

function metricValue(label: string) {
  return metricByLabel.value.get(label)?.value ?? 0
}

const steps = computed(() => [
  {
    icon: IconFileText,
    label: '上传资料',
    detail: `${metricValue('资源')} 份资源`,
    statusText: Number(metricValue('资源')) > 0 ? '已上传' : '待上传',
  },
  {
    icon: IconSparkles,
    label: 'AI 抽取',
    detail: props.extractionStatus === '暂无记录' ? '等待资源' : props.extractionStatus || '等待资源',
    statusText: props.extractionStatus || '等待触发',
  },
  {
    icon: IconShieldCheck,
    label: '人工审核',
    detail: `${metricValue('待审核')} 项待处理`,
    statusText: Number(metricValue('待审核')) > 0 ? `${metricValue('待审核')} 待审核` : '无待办',
    isAlert: Number(metricValue('待审核')) > 0,
  },
  {
    icon: IconNetwork,
    label: '正式图谱',
    detail: `${metricValue('知识点')} / ${metricValue('关系')} 节点 / 关系`,
    statusText: Number(metricValue('知识点')) > 0 ? '已发布' : '未就绪',
  },
])

const activeStep = computed(() => {
  if (Number(metricValue('资源')) === 0) return 1
  if (Number(metricValue('待审核')) > 0) return 3
  if (props.extractionStatus && props.extractionStatus !== '暂无记录' && props.extractionStatus !== '已完成') return 2
  return metricValue('知识点') || metricValue('关系') ? 4 : 2
})
</script>

<template>
  <div
    v-smooth-corner
    class="rounded-2xl border border-border/80 bg-card p-6 shadow-xs"
    :aria-label="ariaLabel"
  >
    <div class="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-5">
      <div>
        <h3 class="text-base font-semibold text-foreground tracking-tight flex items-center gap-2">
          <span>课程知识建设工作流</span>
          <span class="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            Stage {{ activeStep }} / 4
          </span>
        </h3>
        <p class="text-xs text-muted-foreground mt-0.5">
          AI 仅生成候选草稿；人工审核通过后，知识实体与关系方可合并入正式图谱。
        </p>
      </div>
    </div>

    <!-- Stepper Grid -->
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div
        v-for="(step, index) in steps"
        :key="step.label"
        class="group relative flex flex-col justify-between rounded-xl border p-4 transition-all duration-150"
        :class="[
          index + 1 === activeStep
            ? 'border-foreground/30 bg-muted/40 shadow-xs ring-1 ring-foreground/20'
            : index + 1 < activeStep
              ? 'border-border/60 bg-card/60 hover:bg-muted/30'
              : 'border-border/40 bg-muted/15 opacity-75',
        ]"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <div
              class="flex size-7 items-center justify-center rounded-lg text-xs font-semibold"
              :class="[
                index + 1 === activeStep
                  ? 'bg-primary text-primary-foreground shadow-2xs'
                  : index + 1 < activeStep
                    ? 'bg-muted text-foreground border border-border'
                    : 'bg-muted/50 text-muted-foreground',
              ]"
            >
              <IconCheck
                v-if="index + 1 < activeStep"
                class="size-3.5"
              />
              <span v-else>{{ index + 1 }}</span>
            </div>
            <span class="font-semibold text-sm text-foreground">{{ step.label }}</span>
          </div>

          <span
            v-if="step.isAlert"
            class="inline-flex items-center rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400"
          >
            需处理
          </span>
          <span
            v-else-if="index + 1 === activeStep"
            class="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
          >
            当前步骤
          </span>
        </div>

        <div class="mt-3 flex items-end justify-between">
          <div class="text-xs text-muted-foreground font-medium">
            {{ step.detail }}
          </div>
          <component
            :is="step.icon"
            class="size-4 text-muted-foreground/50 transition-colors group-hover:text-muted-foreground"
          />
        </div>
      </div>
    </div>
  </div>
</template>

