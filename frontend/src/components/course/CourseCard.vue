<script setup lang="ts">
import {
  IconArrowRight,
  IconDots,
  IconFileText,
  IconGitBranch,
  IconSparkles,
} from '@tabler/icons-vue'
import { Badge } from '@/components/ui/badge'
import type { Course } from '../../types'
import AppCardLink from '../primitives/AppCardLink.vue'
import CourseCover from './CourseCover.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
withDefaults(defineProps<{ course: Course; featured?: boolean }>(), { featured: false })
</script>
<template>
  <AppCardLink
    :to="`/courses/${course.id}`"
    :label="`打开课程${course.name}`"
    class="workspace-course-link group"
  >
    <article
      v-smooth-corner
      class="workspace-course-card course-management-course-card"
    >
      <CourseCover
        :course="course"
        class="workspace-course-cover course-management-course-cover"
      />
      <div class="workspace-course-copy course-management-course-copy">
        <div class="workspace-title-row">
          <h3>{{ course.name }}</h3><Badge
            v-if="featured"
            variant="secondary"
            class="rounded-(--kg-apple-radius-pill)"
          >
            当前课程
          </Badge>
          <IconDots
            class="course-management-course-more"
            aria-hidden="true"
          />
        </div>
        <span class="course-management-course-code-line">{{ course.code || '课程空间' }}</span>
        <p>{{ course.description || '上传资料，开始建设课程知识图谱。' }}</p>
        <div class="workspace-context-line">
          <span
            v-if="course.resource_count === 0 && course.node_count === 0 && course.relation_count === 0"
            class="course-management-course-status text-[11px] h-5 py-0 px-2"
          >
            <span class="status-dot" aria-hidden="true" />
            未初始化
          </span>
          <span class="course-card-stats inline-flex items-center gap-2 text-muted-foreground text-xs">
            <span class="inline-flex items-center gap-0.5"><IconFileText class="size-3" /> {{ course.resource_count }}</span>
            <span class="inline-flex items-center gap-0.5"><IconSparkles class="size-3" /> {{ course.node_count }}</span>
            <span class="inline-flex items-center gap-0.5"><IconGitBranch class="size-3" /> {{ course.relation_count }}</span>
          </span>
          <IconArrowRight
            class="ml-auto size-3.5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all"
            aria-hidden="true"
          />
        </div>
      </div>
    </article>
  </AppCardLink>
</template>
