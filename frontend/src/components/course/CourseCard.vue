<script setup lang="ts">
import type { Course } from '../../types'
import AppCardLink from '../primitives/AppCardLink.vue'
import AppIcon from '../primitives/AppIcon.vue'
import CourseCover from './CourseCover.vue'

defineProps<{ course: Course }>()
</script>

<template>
  <AppCardLink
    class="course-library-link"
    :to="`/courses/${course.id}`"
    :label="`打开课程${course.name}`"
  >
    <article class="course-library-card">
      <CourseCover
        class="course-library-cover"
        :course="course"
      />
      <span class="course-library-heading">
        <span>
          <small>{{ course.code || '课程空间' }}</small>
          <strong>{{ course.name }}</strong>
        </span>
        <span class="course-library-icon"><AppIcon name="book" /></span>
      </span>
      <p>{{ course.description || '暂无课程描述' }}</p>
      <span class="course-library-bottom">
        <span class="course-library-stats">
          <span><strong>{{ course.resource_count }}</strong><small>资源</small></span>
          <span><strong>{{ course.node_count }}</strong><small>节点</small></span>
          <span><strong>{{ course.relation_count }}</strong><small>关系</small></span>
        </span>
        <span class="course-library-footer">进入课程 <AppIcon
          name="next"
          :size="14"
        /></span>
      </span>
    </article>
  </AppCardLink>
</template>
