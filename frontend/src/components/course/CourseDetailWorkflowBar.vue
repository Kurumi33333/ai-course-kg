<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
import CourseWorkflowNav from './CourseWorkflowNav.vue'
import type { Course } from '../../types'

defineProps<{
  course: Course | null
  courseId: number
  activeSection: 'resources' | 'extraction'
  resourceCount: number
  resourceReadyCount: number
  taskCount: number
}>()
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
      :resource-count="resourceCount"
      :node-count="course.node_count"
    />
    <div
      v-else
      class="flex-1 flex items-center gap-2"
    >
      <Skeleton class="h-8 w-28 rounded-lg" />
      <Skeleton class="h-8 w-28 rounded-lg" />
    </div>

    <div
      v-if="course"
      class="flex min-w-0 flex-wrap items-center gap-4 px-2 py-1 text-xs text-muted-foreground border-t lg:border-t-0 lg:border-l border-border/60 lg:pl-5"
    >
      <span class="inline-flex items-center gap-1.5 font-medium">
        <span>资源</span>
        <strong class="font-mono text-foreground font-bold">{{ course.resource_count }}</strong>
      </span>
      <span class="text-border">·</span>
      <span class="inline-flex items-center gap-1.5 font-medium">
        <span>知识点</span>
        <strong class="font-mono text-foreground font-bold">{{ course.node_count }}</strong>
      </span>
      <span class="text-border">·</span>
      <span class="inline-flex items-center gap-1.5 font-medium">
        <span>关系</span>
        <strong class="font-mono text-foreground font-bold">{{ course.relation_count }}</strong>
      </span>
      <span class="text-border">·</span>
      <span class="inline-flex items-center gap-1.5 font-medium">
        <span>可抽取</span>
        <strong class="font-mono text-foreground font-bold">{{ resourceReadyCount }}</strong>
      </span>
      <span class="text-border">·</span>
      <span class="inline-flex items-center gap-1.5 font-medium">
        <span>抽取任务</span>
        <strong class="font-mono text-foreground font-bold">{{ taskCount }}</strong>
      </span>
    </div>
    <div
      v-else
      class="flex items-center gap-3 shrink-0"
    >
      <Skeleton class="h-4 w-48 rounded-md" />
    </div>
  </section>
</template>
