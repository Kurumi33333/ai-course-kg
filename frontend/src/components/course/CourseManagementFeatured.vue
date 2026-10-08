<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconDots,
  IconInfoCircle,
  IconFiles,
  IconDownload,
  IconShieldCheck,
  IconSparkles,
  IconUpload,
} from '@tabler/icons-vue'
import type { Course } from '../../types'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { Button } from '../ui/button'
import { Badge } from '@/components/ui/badge'
import CourseCover from './CourseCover.vue'
import CourseMoreActionsMenu, { type CourseMoreActionsMenuItem } from './CourseMoreActionsMenu.vue'

const props = defineProps<{
  course: Course
  isEmpty: boolean
  isAdmin: boolean
  pendingReviewCount: number
  exporting: boolean
}>()

defineEmits<{
  export: []
}>()

const menuItems = computed<CourseMoreActionsMenuItem[]>(() => [
  { id: 'details', label: '课程详情', icon: IconInfoCircle, to: `/courses/${props.course.id}` },
  { id: 'resources', label: '管理课程资源', icon: IconFiles, to: `/courses/${props.course.id}/resources` },
  ...(props.course.resource_count > 0
    ? [{ id: 'extraction', label: '自动抽取知识', icon: IconSparkles, to: `/courses/${props.course.id}/extraction` }]
    : []),
  ...(props.isAdmin && props.pendingReviewCount === 0
    ? [{ id: 'review', label: '审核与优化', icon: IconShieldCheck, to: `/courses/${props.course.id}/review` }]
    : []),
  { id: 'divider', label: '', separator: true },
  { id: 'export', label: props.exporting ? '正在生成报告…' : '导出报告', icon: IconDownload, disabled: props.exporting },
])

const primaryAction = computed(() => {
  const course = props.course
  if (props.isAdmin && props.pendingReviewCount > 0) {
    return {
      to: `/courses/${course.id}/review`,
      label: `审核 ${props.pendingReviewCount} 项待处理`,
      icon: IconShieldCheck,
    }
  }
  if (course.resource_count === 0) {
    return { to: `/courses/${course.id}/resources`, label: '上传课程资源', icon: IconUpload }
  }
  if (course.node_count === 0) {
    return { to: `/courses/${course.id}/extraction`, label: '开始抽取知识', icon: IconSparkles }
  }
  return { to: `/courses/${course.id}`, label: '进入图谱工作台', icon: IconArrowRight }
})

const secondaryAction = computed(() => primaryAction.value.to === `/courses/${props.course.id}`
  ? { to: `/courses/${props.course.id}/graph`, label: '查看图谱' }
  : { to: `/courses/${props.course.id}`, label: '进入图谱工作台' })

const courseMetrics = computed(() => [
  { label: '资源', value: props.course.resource_count },
  { label: '知识点', value: props.course.node_count },
  { label: '关系', value: props.course.relation_count },
])
</script>

<template>
  <section
    class="course-management-featured"
    aria-labelledby="course-management-featured-title"
  >
    <AppMaterialCard
      class="course-management-paper"
      content-class="course-management-paper-content"
    >
      <div class="course-management-featured-summary">
        <div class="course-management-featured-topline">
          <span class="course-management-featured-eyebrow">当前课程</span>
          <CourseMoreActionsMenu
            :items="menuItems"
            label="更多课程操作"
            @select="id => id === 'export' && $emit('export')"
          >
            <template #trigger>
              <IconDots />
            </template>
          </CourseMoreActionsMenu>
        </div>
        <div class="course-management-featured-identity">
          <div class="course-management-featured-cover">
            <CourseCover :course="course" />
          </div>
          <div class="course-management-featured-copy">
            <h2 id="course-management-featured-title">
              {{ course.name }}
            </h2>
            <span class="course-management-featured-code">{{ course.code || '课程空间' }}</span>
            <Badge
              v-if="isEmpty"
              variant="warning"
              shape="pill"
              class="course-management-featured-status"
            >
              未初始化
            </Badge>
          </div>
        </div>
        <p
          v-if="course.description"
          class="course-management-featured-description"
        >
          {{ course.description }}
        </p>
      </div>
      <dl class="course-management-featured-metrics">
        <div
          v-for="metric in courseMetrics"
          :key="metric.label"
          class="course-management-featured-metric"
        >
          <dt>{{ metric.label }}</dt>
          <dd>{{ metric.value }}</dd>
        </div>
      </dl>
      <div class="course-management-featured-next-step">
        <span class="course-management-featured-next-step-label">下一步</span>
        <div class="course-management-featured-actions">
          <Button
            as-child
            size="sm"
            variant="default"
            class="course-management-primary-action shadow-xs"
          >
            <RouterLink
              :to="primaryAction.to"
              class="flex items-center justify-center gap-2"
            >
              <component
                :is="primaryAction.icon"
                class="size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{{ primaryAction.label }}</span>
            </RouterLink>
          </Button>
          <Button
            as-child
            size="sm"
            variant="ghost"
            class="course-management-secondary-action"
          >
            <RouterLink
              :to="secondaryAction.to"
              class="w-full justify-start"
            >
              {{ secondaryAction.label }}
            </RouterLink>
          </Button>
        </div>
      </div>
    </AppMaterialCard>
  </section>
</template>
