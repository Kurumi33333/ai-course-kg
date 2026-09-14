<script setup lang="ts">
import { IconArrowUpRight } from '@tabler/icons-vue'
import { Badge } from '@/components/ui/badge'
import type { Course } from '../../types'
import AppCardLink from '../primitives/AppCardLink.vue'
import CourseCover from './CourseCover.vue'
withDefaults(defineProps<{ course: Course; featured?: boolean }>(), { featured: false })
</script>
<template>
  <AppCardLink
    :to="`/courses/${course.id}`"
    :label="`打开课程${course.name}`"
    class="workspace-course-link"
  >
    <article class="workspace-course-card">
      <CourseCover
        :course="course"
        class="workspace-course-cover"
      />
      <div class="workspace-course-copy">
        <div class="workspace-title-row">
          <h3>{{ course.name }}</h3><Badge
            v-if="featured"
            variant="secondary"
          >
            当前课程
          </Badge>
        </div>
        <p>{{ course.description || '上传资料，开始建设课程知识图谱。' }}</p>
        <div class="workspace-context-line">
          <span>{{ course.resource_count }} 份资源 · {{ course.node_count }} 个知识点 · {{ course.relation_count }} 个关系</span><IconArrowUpRight aria-hidden="true" />
        </div>
      </div>
    </article>
  </AppCardLink>
</template>
