<script setup lang="ts">
import type { Course } from '../../types'
import AppCardLink from '../primitives/AppCardLink.vue'
import AppIcon from '../primitives/AppIcon.vue'
import CourseCover from './CourseCover.vue'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card'

withDefaults(defineProps<{
  course: Course
  featured?: boolean
}>(), {
  featured: false,
})
</script>

<template>
  <AppCardLink
    class="course-library-link"
    :class="{ 'is-featured': featured }"
    :to="`/courses/${course.id}`"
    :label="`打开课程${course.name}`"
  >
    <Card class="course-library-card">
      <CourseCover
        class="course-library-cover"
        :course="course"
      />
      <CardHeader class="course-library-heading">
        <span class="course-library-heading-copy">
          <CardDescription>{{ featured ? '当前课程' : course.code || '课程空间' }}</CardDescription>
          <CardTitle>{{ course.name }}</CardTitle>
        </span>
        <span class="course-library-icon"><AppIcon name="book" /></span>
      </CardHeader>
      <CardContent class="course-library-content">
        <p>{{ course.description || '暂无课程描述' }}</p>
        <small v-if="featured">{{ course.code || '课程空间' }}</small>
      </CardContent>
      <CardFooter class="course-library-bottom">
        <span class="course-library-stats">
          <span><strong>{{ course.resource_count }}</strong><small>{{ course.resource_count ? '资源' : '暂无资源' }}</small></span>
          <span><strong>{{ course.node_count }}</strong><small>{{ course.node_count ? '正式知识' : '暂无正式知识' }}</small></span>
          <span><strong>{{ course.relation_count }}</strong><small>{{ course.relation_count ? '关系' : '暂无关系' }}</small></span>
        </span>
        <span class="course-library-footer">进入课程 <AppIcon
          name="next"
          :size="14"
        /></span>
      </CardFooter>
    </Card>
  </AppCardLink>
</template>
