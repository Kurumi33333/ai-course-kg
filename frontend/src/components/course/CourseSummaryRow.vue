<script setup lang="ts">
import type { Course } from '../../types'
import AppCardLink from '../primitives/AppCardLink.vue'
import AppIcon from '../primitives/AppIcon.vue'
import CourseCover from './CourseCover.vue'

defineProps<{ course: Course }>()
</script>

<template>
  <AppCardLink
    class="course-summary-link"
    :to="`/courses/${course.id}`"
    :label="`打开课程${course.name}`"
  >
    <article class="course-summary-row">
      <CourseCover
        class="course-summary-cover"
        :course="course"
      />
      <span class="course-summary-copy">
        <span class="course-summary-heading">
          <small class="course-summary-status">当前课程</small>
          <strong>{{ course.name }}</strong>
          <small>{{ course.code || '课程空间' }}</small>
        </span>
        <p>{{ course.description || '从课程资料开始，逐步构建正式知识图谱。' }}</p>
        <span class="course-summary-metrics">
          <span><strong>{{ course.resource_count }}</strong><small>资源</small></span>
          <span><strong>{{ course.node_count }}</strong><small>节点</small></span>
          <span><strong>{{ course.relation_count }}</strong><small>关系</small></span>
        </span>
      </span>
      <span class="course-summary-open"><AppIcon name="next" /></span>
    </article>
  </AppCardLink>
</template>
