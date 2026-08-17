<script setup lang="ts">
import {
  IconArrowUpRight,
  IconFolder,
  IconGitBranch,
  IconSparkles,
} from '@tabler/icons-vue'
import type { Course } from '../../types'
import AppCardLink from '../primitives/AppCardLink.vue'
import CourseCover from './CourseCover.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'

withDefaults(defineProps<{
  course: Course
  featured?: boolean
}>(), {
  featured: false,
})
</script>

<template>
  <AppCardLink
    class="course-library-link group block h-full select-none"
    :class="{ 'is-featured': featured }"
    :to="`/courses/${course.id}`"
    :label="`打开课程${course.name}`"
  >
    <div
      v-smooth-corner
      class="course-library-card flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-border hover:shadow-md"
      :class="{ 'ring-1 ring-primary/40 border-primary/40': featured }"
    >
      <!-- Media Cover -->
      <div class="course-library-media relative aspect-16/9 w-full overflow-hidden bg-muted/40">
        <CourseCover
          class="course-library-cover size-full object-cover transition-transform duration-300 group-hover:scale-103"
          :course="course"
        />
        <!-- Top Badges Overlay -->
        <div class="course-library-badges absolute inset-x-3 top-3 flex items-center justify-between gap-2 pointer-events-none">
          <span
            v-if="featured"
            class="course-badge-featured inline-flex items-center gap-1.5 rounded-full bg-primary/90 px-2.5 py-1 text-[11px] font-semibold text-primary-foreground shadow-xs backdrop-blur-md"
          >
            <IconSparkles class="size-3 text-amber-300" />
            <span>当前课程</span>
          </span>
          <span v-else />

          <span
            v-if="course.code"
            class="course-badge-code inline-flex items-center rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-mono font-medium text-white shadow-2xs backdrop-blur-md border border-white/15 ml-auto"
          >
            {{ course.code }}
          </span>
        </div>
      </div>

      <!-- Card Body -->
      <div class="course-library-body flex flex-1 flex-col justify-between p-5">
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-mono uppercase tracking-wider text-muted-foreground/80">
              {{ featured ? '当前选中课程空间' : (course.code || '课程空间') }}
            </span>
          </div>

          <h3 class="course-library-title text-base font-bold tracking-tight text-foreground group-hover:text-primary transition-colors line-clamp-1">
            {{ course.name }}
          </h3>

          <p class="course-library-description text-xs text-muted-foreground line-clamp-2 leading-relaxed min-h-[2.25rem]">
            {{ course.description || '从课程资料开始，逐步构建可靠、结构化、可追溯的领域知识图谱。' }}
          </p>
        </div>

        <!-- Card Footer -->
        <div class="course-library-bottom mt-5 border-t border-border/50 pt-4">
          <div class="flex items-center justify-between gap-3 text-xs">
            <div class="course-library-stats flex items-center gap-3 text-muted-foreground font-medium">
              <span class="inline-flex items-center gap-1">
                <IconFolder class="size-3.5 text-muted-foreground/70" />
                <strong class="font-bold text-foreground font-mono">{{ course.resource_count }}</strong>
                <small class="text-[10px]">资源</small>
              </span>
              <span class="inline-flex items-center gap-1">
                <IconSparkles class="size-3.5 text-muted-foreground/70" />
                <strong class="font-bold text-foreground font-mono">{{ course.node_count }}</strong>
                <small class="text-[10px]">知识点</small>
              </span>
              <span class="inline-flex items-center gap-1">
                <IconGitBranch class="size-3.5 text-muted-foreground/70" />
                <strong class="font-bold text-foreground font-mono">{{ course.relation_count }}</strong>
                <small class="text-[10px]">关系</small>
              </span>
            </div>

            <span class="course-library-footer inline-flex items-center gap-1 font-semibold text-foreground group-hover:text-primary transition-colors">
              <span>进入课程</span>
              <IconArrowUpRight class="course-arrow-icon size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </div>
      </div>
    </div>
  </AppCardLink>
</template>

