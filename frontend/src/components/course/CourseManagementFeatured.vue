<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconBook,
  IconDots,
  IconInfoCircle,
  IconFiles,
  IconDownload,
  IconShieldCheck,
  IconSparkles,
  IconUpload,
} from '@tabler/icons-vue'
import type { Course } from '../../types'
import type { CourseMetric } from '../../composables/useCourseManagementWorkspace'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { Button } from '../ui/button'
import { Badge } from '@/components/ui/badge'
import SmoothDropdown, { type SmoothDropdownItem } from '../ui/dropdown-menu/SmoothDropdown.vue'

const props = defineProps<{
  course: Course
  artSrc: string
  isEmpty: boolean
  metrics: CourseMetric[]
  isAdmin: boolean
  pendingReviewCount: number
  exporting: boolean
}>()

defineEmits<{
  export: []
}>()

const menuItems = computed<SmoothDropdownItem[]>(() => [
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
</script>

<template>
  <section
    class="course-management-featured"
    aria-labelledby="course-management-featured-title"
  >
    <AppMaterialCard
      class="course-management-paper"
      content-class="course-management-paper-content"
      paper-tone="overview"
      paper-in-dark
      :clip-content="false"
    >
      <div
        class="course-management-featured-scroll-content"
        role="region"
        aria-label="当前课程档案内容"
        tabindex="0"
      >
        <div class="course-management-featured-topline">
          <span class="course-management-featured-eyebrow">当前课程 / {{ course.code || '课程空间' }}</span>
          <SmoothDropdown
            :items="menuItems"
            label="更多课程操作"
            close-on-select
            @select="id => id === 'export' && $emit('export')"
          >
            <template #trigger>
              <IconDots />
            </template>
          </SmoothDropdown>
        </div>
        <div class="course-management-featured-identity">
          <img
            v-if="artSrc"
            class="course-management-featured-thumbnail"
            :src="artSrc"
            :alt="course.name ? `${course.name} 封面` : '课程封面'"
          >
          <div
            v-else
            class="course-management-featured-thumbnail flex items-center justify-center bg-muted text-muted-foreground border border-border"
            role="img"
            :aria-label="course.name ? `${course.name} 封面` : '课程封面'"
          >
            <IconBook class="size-6 stroke-[1.5]" />
          </div>
          <div class="course-management-featured-copy">
            <h2 id="course-management-featured-title">
              {{ course.name }}
            </h2>
            <Badge
              v-if="isEmpty"
              variant="warning"
              shape="pill"
            >
              未初始化
            </Badge>
          </div>
        </div>
        <p class="course-management-featured-description">
          {{ course.description || '管理课程资源，探索知识的结构，让学习更有深度。' }}
        </p>

        <dl class="course-management-featured-metrics">
          <div
            v-for="metric in metrics"
            :key="metric.label"
            class="course-management-metric-tile"
          >
            <div class="course-management-metric-header">
              <component
                :is="metric.icon"
                class="course-management-metric-icon"
                aria-hidden="true"
              />
              <dt>{{ metric.label }}</dt>
            </div>
            <dd>{{ metric.value }}</dd>
          </div>
        </dl>
      </div>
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
          variant="outline"
          class="course-management-secondary-action"
        >
          <RouterLink :to="secondaryAction.to">
            {{ secondaryAction.label }}
          </RouterLink>
        </Button>
      </div>
    </AppMaterialCard>
  </section>
</template>
