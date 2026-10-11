<script setup lang="ts">
import { Spinner } from '@/components/ui/spinner'
import { vSmoothCorner } from '../../directives/smoothCorner'
import CourseWorkflowNav from './CourseWorkflowNav.vue'
import type { Course } from '../../types'

withDefaults(defineProps<{
  course: Course | null
  courseId: number
  activeSection: 'resources' | 'extraction'
  showStats?: boolean
}>(), {
  showStats: true,
})
</script>

<template>
  <section
    v-smooth-corner
    class="workspace-toolbar flex-wrap"
  >
    <CourseWorkflowNav
      v-if="course"
      class="flex-1"
      :course-id="courseId"
      :active="activeSection"
    />
    <div
      v-else
      role="status"
      aria-label="正在加载课程工作流"
      class="flex-1 flex items-center gap-2"
    >
      <Spinner class="size-4 text-muted-foreground" />
    </div>

    <div
      v-if="course && showStats"
      class="course-detail-workflow-stats flex min-w-0 flex-wrap items-center gap-4 px-2 py-1 text-xs text-muted-foreground border-t lg:border-t-0 lg:border-l border-border/60 lg:pl-5"
    >
      <span class="inline-flex items-center gap-1.5 font-medium">
        <span>资源</span>
        <strong class="text-foreground font-bold tabular-nums">{{ course.resource_count }}</strong>
      </span>
      <span class="text-border">·</span>
      <span class="inline-flex items-center gap-1.5 font-medium">
        <span>知识点</span>
        <strong class="text-foreground font-bold tabular-nums">{{ course.node_count }}</strong>
      </span>
      <span class="text-border">·</span>
      <span class="inline-flex items-center gap-1.5 font-medium">
        <span>关系</span>
        <strong class="text-foreground font-bold tabular-nums">{{ course.relation_count }}</strong>
      </span>
    </div>
  </section>
</template>
