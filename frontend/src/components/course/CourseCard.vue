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
    <Card
      class="course-library-card"
      :class="{ 'is-featured': featured }"
    >
      <div class="course-library-media">
        <CourseCover
          class="course-library-cover"
          :course="course"
        />
        <div class="course-library-badges">
          <span
            v-if="featured"
            class="course-badge-featured"
          >
            <AppIcon
              name="sparkles"
              :size="12"
            />
            当前课程
          </span>
          <span
            v-if="course.code"
            class="course-badge-code"
          >
            {{ course.code }}
          </span>
        </div>
      </div>

      <div class="course-library-body">
        <CardHeader class="course-library-heading">
          <div class="course-library-heading-copy">
            <CardDescription class="course-library-code-label">
              {{ featured ? '当前选中课程' : (course.code || '课程空间') }}
            </CardDescription>
            <CardTitle class="course-library-title">
              {{ course.name }}
            </CardTitle>
          </div>
          <span
            class="course-library-icon"
            aria-hidden="true"
          >
            <AppIcon
              name="book"
              :size="18"
            />
          </span>
        </CardHeader>

        <CardContent class="course-library-content">
          <p class="course-library-description">
            {{ course.description || '暂无课程描述' }}
          </p>
          <small
            v-if="featured && course.code"
            class="course-featured-code"
          >{{ course.code }}</small>
        </CardContent>

        <CardFooter class="course-library-bottom">
          <div class="course-library-stats">
            <span class="course-stat-item">
              <strong class="course-stat-value">{{ course.resource_count }}</strong>
              <small class="course-stat-label">资源</small>
            </span>
            <span class="course-stat-item">
              <strong class="course-stat-value">{{ course.node_count }}</strong>
              <small class="course-stat-label">知识点</small>
            </span>
            <span class="course-stat-item">
              <strong class="course-stat-value">{{ course.relation_count }}</strong>
              <small class="course-stat-label">关系</small>
            </span>
          </div>
          <span class="course-library-footer">
            <span>进入课程</span>
            <AppIcon
              name="next"
              :size="14"
              class="course-arrow-icon"
            />
          </span>
        </CardFooter>
      </div>
    </Card>
  </AppCardLink>
</template>
