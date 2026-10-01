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
} from '@tabler/icons-vue'
import type { Course } from '../../types'
import type { CourseMetric, CourseQuickAction } from '../../composables/useCourseManagementWorkspace'
import CourseManagementQuickActions from './CourseManagementQuickActions.vue'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { Button } from '../ui/button'
import { Badge } from '@/components/ui/badge'
import SmoothDropdown, { type SmoothDropdownItem } from '../ui/dropdown-menu/SmoothDropdown.vue'

const props = defineProps<{
  course: Course
  artSrc: string
  isEmpty: boolean
  metrics: CourseMetric[]
  actions: CourseQuickAction[]
  exporting: boolean
}>()

defineEmits<{
  export: []
}>()

const menuItems = computed<SmoothDropdownItem[]>(() => [
  { id: 'details', label: '课程详情', icon: IconInfoCircle, to: `/courses/${props.course.id}` },
  { id: 'resources', label: '管理课程资源', icon: IconFiles, to: `/courses/${props.course.id}/resources` },
  { id: 'divider', label: '', separator: true },
  { id: 'export', label: '导出报告', icon: IconDownload },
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
      paper-tone="overview"
      paper-in-dark
      :clip-content="false"
    >
      <span class="course-management-featured-eyebrow">当前课程 / {{ course.code || '课程空间' }}</span>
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
      <div class="course-management-featured-actions">
        <Button
          as-child
          size="sm"
          variant="default"
          class="course-management-primary-action shadow-xs"
        >
          <RouterLink
            :to="`/courses/${course.id}`"
            class="flex items-center gap-1"
          >
            <span>进入图谱工作台</span>
            <IconArrowRight class="size-4" />
          </RouterLink>
        </Button>
        <Button
          as-child
          size="sm"
          variant="outline"
          class="course-management-secondary-action"
        >
          <RouterLink :to="`/courses/${course.id}/graph`">
            查看图谱
          </RouterLink>
        </Button>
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
    </AppMaterialCard>
    <div class="course-management-featured-action-rail app-frosted-surface">
      <CourseManagementQuickActions
        :actions="actions"
        :exporting="exporting"
        @export="$emit('export')"
      />
    </div>
  </section>
</template>
