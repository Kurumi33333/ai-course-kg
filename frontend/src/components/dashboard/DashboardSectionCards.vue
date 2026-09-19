<script setup lang="ts">
import { computed } from 'vue'
import {
  IconCheck,
  IconCube,
  IconFileDescription,
  IconSearch,
  IconShare,
} from '@tabler/icons-vue'
import type { DashboardMetricItem, DashboardNextAction } from '../../types'

const props = defineProps<{
  items: DashboardMetricItem[]
  extractionStatus?: string
  nextAction: DashboardNextAction
}>()

const metricByLabel = computed(() => new Map(props.items.map((item) => [item.label, item])))

function metricValue(label: string) {
  return metricByLabel.value.get(label)?.value ?? 0
}

const activeStep = computed(() => {
  if (Number(metricValue('资源')) === 0) return 1
  if (Number(metricValue('待审核')) > 0) return 3
  if (props.extractionStatus && props.extractionStatus !== '暂无记录' && props.extractionStatus !== '已完成') return 2
  return metricValue('知识点') || metricValue('关系') ? 4 : 2
})

const steps = computed(() => [
  {
    label: '上传课程资源',
    detail: '支持 PDF / DOCX / TXT\n自动识别内容',
    icon: IconFileDescription,
  },
  {
    label: '抽取实体与关系',
    detail: '自动识别知识点、概念\n及其关系',
    icon: IconCube,
  },
  {
    label: '审核并优化',
    detail: '人工审核抽取结果\n确保准确性',
    icon: IconSearch,
  },
  {
    label: '生成知识图谱',
    detail: '形成可视化的知识结构',
    icon: IconShare,
  },
])
</script>

<template>
  <section
    class="dashboard-home-build"
    aria-labelledby="dashboard-home-build-title"
  >
    <div class="dashboard-home-build-copy">
      <h2 id="dashboard-home-build-title">
        从课程资料开始，构建知识图谱
      </h2>

      <ol class="dashboard-home-build-steps">
        <li
          v-for="(step, index) in steps"
          :key="step.label"
          :data-active="index + 1 === activeStep"
          :data-complete="index + 1 < activeStep"
          :aria-current="index + 1 === activeStep ? 'step' : undefined"
        >
          <span class="dashboard-home-build-step-track">
            <component
              :is="index + 1 < activeStep ? IconCheck : step.icon"
              class="dashboard-home-build-step-icon"
              aria-hidden="true"
            />
          </span>
          <span class="dashboard-home-build-step-copy">
            <strong>{{ step.label }}</strong>
            <small>{{ step.detail }}</small>
          </span>
        </li>
      </ol>
    </div>
  </section>
</template>
