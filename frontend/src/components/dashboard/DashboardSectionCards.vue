<script setup lang="ts">
import { computed } from 'vue'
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
    label: '上传资料',
    detail: `${metricValue('资源')} 份资源`,
  },
  {
    label: 'AI 抽取',
    detail: props.extractionStatus === '暂无记录' ? '等待资源' : props.extractionStatus || '等待资源',
  },
  {
    label: '人工审核',
    detail: `${metricValue('待审核')} 项待处理`,
  },
  {
    label: '正式图谱',
    detail: `${metricValue('知识点')} / ${metricValue('关系')} 节点 / 关系`,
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
  <section
    v-smooth-corner
    class="dashboard-workflow"
    data-glass-surface="workflow"
    :aria-label="ariaLabel"
  >
    <header class="dashboard-workflow-header">
      <h2>建设进度</h2>
      <p>AI 仅生成候选；人工审核通过后，知识才进入正式图谱。</p>
    </header>
    <ol class="dashboard-workflow-list">
      <li
        v-for="(step, index) in steps"
        :key="step.label"
        class="dashboard-workflow-step"
        :data-active="index + 1 === activeStep"
        :aria-current="index + 1 === activeStep ? 'step' : undefined"
      >
        <div class="dashboard-workflow-track">
          <span class="dashboard-workflow-index">{{ index + 1 }}</span>
          <span
            v-if="index < steps.length - 1"
            class="dashboard-workflow-connector"
            :data-complete="index + 1 < activeStep"
          />
        </div>
        <div class="dashboard-workflow-copy">
          <strong>{{ step.label }}</strong>
          <small>{{ step.detail }}</small>
        </div>
      </li>
    </ol>
  </section>
</template>
