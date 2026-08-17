<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import type { Course } from '../../types'
import AppIcon from '../primitives/AppIcon.vue'
import CourseCover from '../course/CourseCover.vue'

defineProps<{
  featuredCourse: Course | null
  supportingCourses: Course[]
}>()
</script>

<template>
  <section
    class="dashboard-course-workspace"
    aria-labelledby="dashboard-course-workspace-title"
  >
    <header class="dashboard-section-heading">
      <div>
        <p class="section-label">
          课程工作区
        </p>
        <h2
          id="dashboard-course-workspace-title"
          class="section-title"
        >
          当前课程
        </h2>
      </div>
      <Button
        as-child
        variant="ghost"
        size="sm"
      >
        <RouterLink to="/courses">
          查看全部课程
          <AppIcon
            name="next"
            data-icon="inline-end"
          />
        </RouterLink>
      </Button>
    </header>

    <div class="dashboard-course-workspace-grid">
      <Card
        v-if="featuredCourse"
        class="dashboard-current-course"
      >
        <CardHeader class="dashboard-current-course-header">
          <div class="dashboard-current-course-heading">
            <CourseCover
              :course="featuredCourse"
              class="dashboard-current-course-cover"
            />
            <div class="min-w-0">
              <CardDescription>主课程</CardDescription>
              <CardTitle class="truncate">
                {{ featuredCourse.name }}
              </CardTitle>
              <p class="dashboard-current-course-code">
                {{ featuredCourse.code || '课程空间' }}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent class="dashboard-current-course-content">
          <p class="dashboard-current-course-description">
            {{ featuredCourse.description || '从课程资料开始，逐步构建正式知识图谱。' }}
          </p>
          <dl class="dashboard-course-metrics">
            <div>
              <dt>资源</dt>
              <dd>{{ featuredCourse.resource_count }}</dd>
            </div>
            <div>
              <dt>知识点</dt>
              <dd>{{ featuredCourse.node_count }}</dd>
            </div>
            <div>
              <dt>关系</dt>
              <dd>{{ featuredCourse.relation_count }}</dd>
            </div>
          </dl>
        </CardContent>
        <CardFooter class="dashboard-current-course-footer">
          <Button
            as-child
            size="sm"
          >
            <RouterLink :to="`/courses/${featuredCourse.id}`">
              进入课程
              <AppIcon
                name="next"
                data-icon="inline-end"
              />
            </RouterLink>
          </Button>
        </CardFooter>
      </Card>

      <Card class="dashboard-supporting-course-card">
        <CardHeader>
          <CardTitle>其他课程</CardTitle>
          <CardDescription>按知识点数量展示可继续建设的课程。</CardDescription>
        </CardHeader>
        <CardContent class="dashboard-supporting-course-list">
          <p
            v-if="!supportingCourses.length"
            class="dashboard-supporting-course-empty"
          >
            暂无其它课程
          </p>
          <RouterLink
            v-for="course in supportingCourses"
            :key="course.id"
            :to="`/courses/${course.id}`"
            class="dashboard-supporting-course-row transition-colors hover:bg-muted/50"
          >
            <span class="dashboard-supporting-course-icon">
              <AppIcon name="book" />
            </span>
            <span class="dashboard-supporting-course-copy">
              <strong>{{ course.name }}</strong>
              <small>{{ course.node_count ? `${course.node_count} 个正式知识` : '暂无正式知识' }} · {{ course.resource_count ? `${course.resource_count} 个资源` : '暂无资源' }}</small>
            </span>
            <AppIcon
              name="next"
              class="dashboard-supporting-course-arrow"
            />
          </RouterLink>
        </CardContent>
      </Card>
    </div>
  </section>
</template>
