<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { Course } from '../../types'
import MotionCard from '../motion/MotionCard.vue'
import SmoothCard from '../primitives/SmoothCard.vue'
import SolarIcon from '../primitives/SolarIcon.vue'

defineProps<{ course: Course }>()
</script>

<template>
  <MotionCard>
    <RouterLink :to="`/courses/${course.id}`" class="block">
      <SmoothCard>
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-lg font-semibold">{{ course.name }}</p>
            <p class="mt-2 line-clamp-2 min-h-11 text-sm text-[var(--kg-muted-foreground)]">{{ course.description || '暂无课程描述' }}</p>
          </div>
          <span class="rounded-[var(--kg-radius-md)] bg-blue-50 p-2 text-[var(--kg-primary)]"><SolarIcon name="book" /></span>
        </div>
        <div class="mt-5 grid grid-cols-3 gap-3 text-sm">
          <div><b>{{ course.resource_count }}</b><span class="ml-1 text-slate-500">资源</span></div>
          <div><b>{{ course.node_count }}</b><span class="ml-1 text-slate-500">节点</span></div>
          <div><b>{{ course.relation_count }}</b><span class="ml-1 text-slate-500">关系</span></div>
        </div>
      </SmoothCard>
    </RouterLink>
  </MotionCard>
</template>
