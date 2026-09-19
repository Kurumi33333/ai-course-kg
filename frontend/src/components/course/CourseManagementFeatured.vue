<script setup lang="ts">
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconDots,
} from '@tabler/icons-vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
import type { Course } from '../../types'
import type { CourseMetric, CourseQuickAction } from '../../composables/useCourseManagementWorkspace'
import CourseCover from './CourseCover.vue'
import CourseManagementQuickActions from './CourseManagementQuickActions.vue'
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
    <div
      v-smooth-corner
      class="course-management-featured-hero"
      style="corner-shape: squircle;"
    >
      <div class="course-management-featured-main">
        <div class="course-management-featured-identity">
          <CourseCover
            :course="course"
            class="course-management-featured-cover"
          />
          <div class="course-management-featured-copy">
            <span class="course-management-featured-eyebrow">当前课程</span>
            <div class="course-management-featured-title-row">
              <h2 id="course-management-featured-title">
                {{ course.name }}
              </h2>
              <span class="course-management-course-code">{{ course.code || '课程空间' }}</span>
              <Badge
                v-if="isEmpty"
                :variant="statusTone.pending"
                class="h-[22px] px-2 font-normal"
              >
                <span
                  class="size-1.5 rounded-full bg-current opacity-80 mr-1.5"
                  aria-hidden="true"
                />
                未初始化
              </Badge>
            </div>
            <p>{{ course.description || '管理课程资源，探索知识的结构，让学习更有深度。' }}</p>
          </div>
        </div>

        <div class="course-management-featured-actions">
          <Button
            as-child
            size="sm"
            variant="default"
            class="h-8 px-4 font-medium rounded-full [corner-shape:round] bg-[#2f82ff] hover:bg-[#2f82ff]/90 shadow-[0_0_16px_-4px_rgba(47,130,255,0.4)] transition-all hover:scale-105"
          >
            <RouterLink :to="`/courses/${course.id}`" class="flex items-center gap-1">
              <span>继续课程</span>
              <IconArrowRight class="size-4" />
            </RouterLink>
          </Button>
          <Button
            as-child
            size="sm"
            shape="pill"
            variant="outline"
            class="px-4 [corner-shape:round]"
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
                class="size-7 [corner-shape:round]"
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
      </div>

      <aside
        class="course-management-featured-art"
        aria-label="当前课程封面"
      >
        <img
          :src="artSrc"
          alt=""
        >
        <div class="course-management-featured-art-copy">
          <span>{{ (course.name || 'COURSE').toUpperCase() }}</span>
          <small>课程知识图谱</small>
        </div>
      </aside>
    </div>

    <aside
      class="course-management-featured-action-rail"
      aria-label="课程快捷操作"
    >
      <CourseManagementQuickActions
        :actions="actions"
        :exporting="exporting"
        @export="$emit('export')"
      />
    </aside>
  </section>
</template>
