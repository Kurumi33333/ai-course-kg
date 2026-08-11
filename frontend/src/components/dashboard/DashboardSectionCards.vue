<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '../primitives/AppIcon.vue'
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
</script>

<template>
  <section
    class="dashboard-workflow"
    :aria-label="ariaLabel"
  >
    <header class="dashboard-workflow-header">
      <h2>课程建设链路</h2>
      <p>AI 仅生成候选；人工审核通过后，知识才进入正式图谱。</p>
    </header>
    <ol class="dashboard-workflow-list">
      <li class="dashboard-workflow-step">
        <span class="dashboard-workflow-index">1</span>
        <span class="dashboard-workflow-icon">
          <AppIcon name="resource" />
        </span>
        <div class="dashboard-workflow-copy">
          <span>课程资料</span>
          <strong class="tabular-nums">{{ metricValue('资源') }}</strong>
          <small>可用于解析与抽取</small>
        </div>
      </li>
      <li class="dashboard-workflow-step">
        <span class="dashboard-workflow-index">2</span>
        <span class="dashboard-workflow-icon">
          <AppIcon name="extraction" />
        </span>
        <div class="dashboard-workflow-copy">
          <span>候选抽取</span>
          <strong>{{ props.extractionStatus || '暂无记录' }}</strong>
          <small>AI 结果不直接入库</small>
        </div>
      </li>
      <li class="dashboard-workflow-step">
        <span class="dashboard-workflow-index">3</span>
        <span class="dashboard-workflow-icon">
          <AppIcon name="userCheck" />
        </span>
        <div class="dashboard-workflow-copy">
          <span>人工审核</span>
          <strong class="tabular-nums">{{ metricValue('待审核') }}</strong>
          <small>候选知识点与关系</small>
        </div>
      </li>
      <li class="dashboard-workflow-step">
        <span class="dashboard-workflow-index">4</span>
        <span class="dashboard-workflow-icon">
          <AppIcon name="graph" />
        </span>
        <div class="dashboard-workflow-copy">
          <span>正式图谱</span>
          <strong class="tabular-nums">{{ metricValue('知识点') }} / {{ metricValue('关系') }}</strong>
          <small>知识点 / 关系</small>
        </div>
      </li>
    </ol>
  </section>
</template>
