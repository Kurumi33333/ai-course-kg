<script setup lang="ts">
import { computed } from 'vue'
import {
  IconCheck,
  IconFileText,
  IconNetwork,
  IconShieldCheck,
  IconSparkles,
} from '@tabler/icons-vue'
import { Badge } from '@/components/ui/badge'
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
  <section
    class="workspace-workflow"
    :aria-label="ariaLabel"
  >
    <div class="workspace-section-heading">
      <h2>建设进度</h2>
      <span>AI 生成候选，人工审核后进入正式图谱</span>
    </div>
    <ol class="workspace-steps">
      <li
        v-for="(step, index) in steps"
        :key="step.label"
        :aria-current="index + 1 === activeStep ? 'step' : undefined"
      >
        <IconCheck
          v-if="index + 1 < activeStep"
          aria-hidden="true"
        />
        <component
          :is="step.icon"
          v-else
          aria-hidden="true"
        />
        <div><strong>{{ step.label }}</strong><span>{{ step.detail }}</span></div>
        <Badge
          v-if="step.isAlert"
          variant="warning"
        >
          待处理
        </Badge>
      </li>
    </ol>
  </section>
</template>
