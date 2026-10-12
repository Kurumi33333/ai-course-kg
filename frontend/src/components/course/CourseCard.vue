<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { motion } from 'motion-v'
import {
  ArrowRight,
  FileText,
  GitBranch,
  Sparkles,
} from '@/components/icons/lucide-motion-adapter'
import { Badge } from '@/components/ui/badge'
import type { Course } from '../../types'
import CourseCover from './CourseCover.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
import { useReducedMotion } from '../../design/useReducedMotion'
import { motionTokens } from '../../design/motion'
import { courseRoutes } from '@/lib/routes'
import { vPointerSpotlight } from '@/directives/pointerSpotlight'

const props = withDefaults(defineProps<{
  course: Course
  featured?: boolean
}>(), {
  featured: false,
})

defineEmits<{
  select: [id: number]
}>()

const isUninitialized = computed(() => {
  return props.course.resource_count === 0 && props.course.node_count === 0 && props.course.relation_count === 0
})
const reducedMotion = useReducedMotion()
const cardHover = computed(() => ({
  y: reducedMotion.value ? 0 : -motionTokens.distance.cardHover,
  transition: {
    duration: reducedMotion.value ? 0 : motionTokens.duration.quick,
    ease: motionTokens.easing.out,
  },
}))
</script>

<template>
  <motion.div
    v-pointer-spotlight
    v-smooth-corner
    :initial="false"
    :while-hover="cardHover"
    class="workspace-course-card course-management-course-card group cursor-pointer"
    :class="{ 'is-selected': featured }"
    role="region"
    :aria-label="`课程：${course.name}`"
    tabindex="0"
    @click="$emit('select', course.id)"
    @keydown.enter.prevent="$emit('select', course.id)"
  >
    <div class="course-management-course-media">
      <CourseCover
        :course="course"
        class="workspace-course-cover course-management-course-cover"
      />
    </div>
    <div class="workspace-course-copy course-management-course-copy">
      <span class="course-management-course-code-line">{{ course.code || '课程空间' }}</span>
      <div class="workspace-title-row">
        <h3>
          <RouterLink
            :to="courseRoutes.detail(course.id)"
            class="hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-xs"
            @click.stop
          >
            {{ course.name }}
          </RouterLink>
        </h3>
        <Badge
          v-if="featured"
          variant="secondary"
          shape="pill"
          class="course-management-current-badge font-normal"
        >
          当前课程
        </Badge>
      </div>
      <p>{{ course.description || '上传资料，开始建设课程知识图谱。' }}</p>
      <div class="workspace-context-line">
        <Badge
          v-if="isUninitialized"
          variant="warning"
          shape="pill"
          class="px-2 font-normal"
        >
          未初始化
        </Badge>
        <div
          v-if="!isUninitialized"
          class="course-card-stats inline-flex items-center gap-2.5 text-muted-foreground text-xs"
        >
          <span
            class="course-card-stat course-card-stat-resources inline-flex items-center gap-1 text-2xs tabular-nums"
            :aria-label="'课程资源: ' + course.resource_count"
          >
            <FileText
              class="size-3 shrink-0"
              aria-hidden="true"
            />
            <span>{{ course.resource_count }}</span>
          </span>
          <span
            class="course-card-stat course-card-stat-nodes inline-flex items-center gap-1 text-2xs tabular-nums"
            :aria-label="'知识点: ' + course.node_count"
          >
            <Sparkles
              class="size-3 shrink-0"
              aria-hidden="true"
            />
            <span>{{ course.node_count }}</span>
          </span>
          <span
            class="course-card-stat course-card-stat-relations inline-flex items-center gap-1 text-2xs tabular-nums"
            :aria-label="'知识关系: ' + course.relation_count"
          >
            <GitBranch
              class="size-3 shrink-0"
              aria-hidden="true"
            />
            <span>{{ course.relation_count }}</span>
          </span>
        </div>
        <RouterLink
          :to="courseRoutes.detail(course.id)"
          class="ml-auto inline-flex items-center text-muted-foreground group-hover:text-foreground transition-colors duration-(--motion-duration-quick) ease-[var(--motion-ease-out)]"
          :aria-label="`进入课程 ${course.name}`"
          @click.stop
        >
          <ArrowRight
            class="size-3.5"
            aria-hidden="true"
          />
        </RouterLink>
      </div>
    </div>
  </motion.div>
</template>
