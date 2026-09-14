<script setup lang="ts">
import { IconArrowUpRight, IconDots } from '@tabler/icons-vue'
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
    class="workspace-course-link"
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
          <span>{{ course.resource_count }} 份资源 · {{ course.node_count }} 个知识点 · {{ course.relation_count }} 个关系</span><IconArrowUpRight aria-hidden="true" />
        </div>
      </div>
    </article>
  </AppCardLink>
</template>
