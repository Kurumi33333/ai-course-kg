<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import AppIcon from '../primitives/AppIcon.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
import type { Course, DashboardNextAction } from '../../types'

const props = defineProps<{
  course: Course
  pendingCandidateCount: number
  recentExtractionStatus: string
  nextAction: DashboardNextAction
  exportDisabled?: boolean
}>()

const emit = defineEmits<{
  openTask: []
  exportReport: []
}>()

const lastUpdatedLabel = computed(() => {
  const updatedAt = props.course.updated_at
  if (!updatedAt) return '暂无记录'

  const date = new Date(updatedAt)
  if (Number.isNaN(date.getTime())) return '暂无记录'

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
})

const actionHeading = computed(() => props.nextAction.label === '上传第一份资源'
  ? '上传课程资源'
  : props.nextAction.label)
const actionDescription = computed(() => props.nextAction.label === '上传第一份资源'
  ? '从 PDF / DOCX / TXT 开始，构建可追溯的知识图谱。'
  : props.nextAction.description)
const actionButtonLabel = computed(() => props.nextAction.label === '上传第一份资源'
  ? '上传资源'
  : props.nextAction.label)
const showResourceFormats = computed(() => props.nextAction.label === '上传第一份资源')
const isEmptyCourse = computed(() => (
  props.course.resource_count === 0
  && props.course.node_count === 0
  && props.course.relation_count === 0
))
</script>

<template>
  <section
    v-smooth-corner
    class="dashboard-course-focus"
    data-glass-surface="hero"
    aria-labelledby="dashboard-course-overview-title"
  >
    <div class="dashboard-course-primary">
      <header class="dashboard-course-heading">
        <div class="dashboard-course-focus-copy">
          <div class="dashboard-course-title-line">
            <h2
              id="dashboard-course-overview-title"
              class="dashboard-course-focus-title"
            >
              {{ props.course.name }}
            </h2>
            <span class="dashboard-course-focus-code">
              {{ props.course.code || '课程空间' }}
            </span>
          </div>
          <p class="dashboard-course-focus-description">
            {{ props.course.description || '从课程资料开始，逐步构建可靠、可追溯的知识图谱。' }}
          </p>
          <p
            v-if="isEmptyCourse"
            class="dashboard-course-empty-note"
          >
            当前课程为空，先上传资源，再开始抽取。
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          class="dashboard-course-export"
          :disabled="props.exportDisabled"
          aria-label="导出报告"
          @click="emit('exportReport')"
        >
          <AppIcon name="download" />
        </Button>
      </header>

      <dl class="dashboard-course-metrics">
        <div>
          <AppIcon name="resource" />
          <div class="dashboard-course-metric-copy">
            <dd>{{ props.course.resource_count }}</dd>
            <dt>资源</dt>
          </div>
        </div>
        <div>
          <AppIcon name="relation" />
          <div class="dashboard-course-metric-copy">
            <dd>{{ props.course.node_count }}</dd>
            <dt>知识点</dt>
          </div>
        </div>
        <div>
          <AppIcon name="link" />
          <div class="dashboard-course-metric-copy">
            <dd>{{ props.course.relation_count }}</dd>
            <dt>关系</dt>
          </div>
        </div>
        <div>
          <AppIcon name="clock" />
          <div class="dashboard-course-metric-copy">
            <dt>最近更新</dt>
            <dd>{{ lastUpdatedLabel }}</dd>
          </div>
        </div>
      </dl>
    </div>

    <aside
      class="dashboard-course-action"
      data-glass-surface="action"
      :data-tone="props.nextAction.tone"
    >
      <div class="dashboard-course-action-copy">
        <h3>
          <span class="dashboard-course-action-prefix">下一步</span>
          {{ actionHeading }}
        </h3>
        <p>{{ actionDescription }}</p>
        <span
          v-if="showResourceFormats"
          class="dashboard-course-action-formats"
        >
          PDF · DOCX · TXT
        </span>
      </div>

      <Button
        v-if="props.nextAction.kind === 'task'"
        class="dashboard-course-focus-action"
        @click="emit('openTask')"
      >
        <AppIcon
          name="extraction"
          data-icon="inline-start"
        />
        {{ actionButtonLabel }}
      </Button>
      <Button
        v-else
        as-child
        class="dashboard-course-focus-action"
      >
        <RouterLink :to="props.nextAction.href || `/courses/${props.course.id}`">
          {{ actionButtonLabel }}
          <AppIcon
            name="arrowUpRight"
            data-icon="inline-end"
          />
        </RouterLink>
      </Button>
      <img
        v-if="showResourceFormats"
        class="dashboard-course-action-illustration"
        src="/images/dashboard/upload-resources.png"
        alt=""
        aria-hidden="true"
      >
    </aside>
  </section>
</template>
