<script setup lang="ts">
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconDots,
} from '@tabler/icons-vue'
import type { Course } from '../../types'
import type { CourseMetric, CourseQuickAction } from '../../composables/useCourseManagementWorkspace'
import CourseManagementQuickActions from './CourseManagementQuickActions.vue'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { Button } from '../ui/button'
import { Badge } from '@/components/ui/badge'
import { statusTone } from '@/design/tokens'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

defineProps<{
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
    >
      <span class="course-management-featured-eyebrow">当前课程 / {{ course.code || '课程空间' }}</span>
      <div class="course-management-featured-identity">
        <img
          class="course-management-featured-thumbnail"
          :src="artSrc"
          alt=""
        >
        <div class="course-management-featured-copy">
          <h2 id="course-management-featured-title">
            {{ course.name }}
          </h2>
          <Badge
            v-if="isEmpty"
            :variant="statusTone.pending"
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
        >
          <component
            :is="metric.icon"
            aria-hidden="true"
          />
          <dd>{{ metric.value }}</dd>
          <dt>{{ metric.label }}</dt>
        </div>
      </dl>
      <div class="course-management-featured-actions">
        <Button
          as-child
          size="sm"
          variant="default"
          shape="pill"
          class="course-management-primary-action"
        >
          <RouterLink
            :to="`/courses/${course.id}`"
            class="flex items-center gap-1"
          >
            <span>继续课程</span>
            <IconArrowRight class="size-4" />
          </RouterLink>
        </Button>
        <Button
          as-child
          size="sm"
          shape="pill"
          variant="outline"
          class="course-management-secondary-action"
        >
          <RouterLink :to="`/courses/${course.id}/graph`">
            查看图谱
          </RouterLink>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              variant="outline"
              size="icon"
              shape="circle"
              class="course-management-more-action"
              aria-label="更多课程操作"
            >
              <IconDots class="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem as-child>
              <RouterLink :to="`/courses/${course.id}`">
                课程详情
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem as-child>
              <RouterLink :to="`/courses/${course.id}/resources`">
                管理课程资源
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem @select="$emit('export')">
              导出报告
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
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
