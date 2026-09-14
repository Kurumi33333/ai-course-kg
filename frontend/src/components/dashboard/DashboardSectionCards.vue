<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconBook2,
  IconCheck,
  IconFileTypeDocx,
  IconFileTypePdf,
  IconFileTypeTxt,
  IconTopologyStar3,
  IconUpload,
} from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import type { DashboardMetricItem, DashboardNextAction } from '../../types'

const props = defineProps<{
  items: DashboardMetricItem[]
  extractionStatus?: string
  nextAction: DashboardNextAction
  courseId?: number
}>()

const emit = defineEmits<{
  openTask: []
}>()

const metricByLabel = computed(() => new Map(props.items.map((item) => [item.label, item])))

function metricValue(label: string) {
  return metricByLabel.value.get(label)?.value ?? 0
}

const activeStep = computed(() => {
  if (Number(metricValue('资源')) === 0) return 1
  if (Number(metricValue('待审核')) > 0) return 3
  if (props.extractionStatus && props.extractionStatus !== '暂无记录' && props.extractionStatus !== '已完成') return 2
  return metricValue('知识点') || metricValue('关系') ? 3 : 2
})

const steps = computed(() => [
  {
    label: '上传课程资源',
    detail: '支持 PDF / DOCX / TXT 格式，自动抽取实体与关系。',
  },
  {
    label: '抽取实体与关系',
    detail: '系统将自动从课程资料中识别知识点、概念及其关系。',
  },
  {
    label: '审核并生成正式图谱',
    detail: '审核抽取结果，确认后生成完整的课程知识图谱。',
  },
])

const actionButtonLabel = computed(() => props.nextAction.label === '上传第一份资源'
  ? '上传资源'
  : props.nextAction.label)
const actionHref = computed(() => props.nextAction.href || (props.courseId ? `/courses/${props.courseId}/resources` : '/courses'))

function openPrimaryAction() {
  if (props.nextAction.kind === 'task') emit('openTask')
}
</script>

<template>
  <section
    class="dashboard-home-build"
    aria-labelledby="dashboard-home-build-title"
  >
    <div class="dashboard-home-build-copy">
      <p class="dashboard-home-build-kicker">
        Build Your First Graph
      </p>
      <h2 id="dashboard-home-build-title">
        从课程资料开始，构建知识图谱
      </h2>
      <p class="dashboard-home-build-description">
        上传课程资料，自动抽取实体与关系，经过审核后生成结构化的知识图谱。
      </p>

      <ol class="dashboard-home-build-steps">
        <li
          v-for="(step, index) in steps"
          :key="step.label"
          :data-active="index + 1 === activeStep"
          :data-complete="index + 1 < activeStep"
        >
          <span class="dashboard-home-build-step-track">
            <span class="dashboard-home-build-step-index">
              <IconCheck
                v-if="index + 1 < activeStep"
                aria-hidden="true"
              />
              <span v-else>{{ index + 1 }}</span>
            </span>
            <span
              v-if="index < steps.length - 1"
              class="dashboard-home-build-step-connector"
              aria-hidden="true"
            />
          </span>
          <span class="dashboard-home-build-step-copy">
            <strong>{{ step.label }}</strong>
            <small>{{ step.detail }}</small>
          </span>
        </li>
      </ol>

      <div class="dashboard-home-build-actions">
        <Button
          v-if="props.nextAction.kind === 'task'"
          class="dashboard-home-primary-action"
          @click="openPrimaryAction"
        >
          <IconUpload data-icon="inline-start" />
          {{ actionButtonLabel }}
          <IconArrowRight data-icon="inline-end" />
        </Button>
        <Button
          v-else
          as-child
          class="dashboard-home-primary-action"
        >
          <RouterLink :to="actionHref">
            <IconUpload data-icon="inline-start" />
            {{ actionButtonLabel }}
            <IconArrowRight data-icon="inline-end" />
          </RouterLink>
        </Button>
        <Button
          v-if="props.courseId"
          as-child
          variant="ghost"
          class="dashboard-home-learn-more"
        >
          <RouterLink :to="`/courses/${props.courseId}`">
            了解更多
            <IconArrowRight data-icon="inline-end" />
          </RouterLink>
        </Button>
      </div>
    </div>

    <div
      class="dashboard-home-build-visual"
      aria-hidden="true"
    >
      <div class="dashboard-home-build-doc dashboard-home-build-doc-pdf">
        <IconFileTypePdf />
        <span>PDF</span>
      </div>
      <div class="dashboard-home-build-doc dashboard-home-build-doc-docx">
        <IconFileTypeDocx />
        <span>DOCX</span>
      </div>
      <div class="dashboard-home-build-doc dashboard-home-build-doc-txt">
        <IconFileTypeTxt />
        <span>TXT</span>
      </div>
      <div class="dashboard-home-build-flow-arrow dashboard-home-build-flow-arrow-left">
        <IconArrowRight />
      </div>
      <div class="dashboard-home-build-flow-arrow dashboard-home-build-flow-arrow-center">
        <IconArrowRight />
      </div>
      <div class="dashboard-home-build-flow-arrow dashboard-home-build-flow-arrow-right">
        <IconArrowRight />
      </div>
      <div class="dashboard-home-build-graph-mark">
        <IconTopologyStar3 />
      </div>
      <div class="dashboard-home-build-graph-caption">
        <IconBook2 />
        让课程知识，形成可见的结构
      </div>
    </div>
  </section>
</template>
