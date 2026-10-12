<script setup lang="ts">
import { computed } from 'vue'
import type { Course } from '@/types'
import { resolveCourseCover } from '@/lib/courseCover'
import DomeGallery from '@/components/motion/DomeGallery.vue'

const props = defineProps<{
  courses: Course[]
  selectedId: number | null
}>()

const emit = defineEmits<{
  select: [id: number]
}>()

const images = computed(() => props.courses.map(course => ({
  src: resolveCourseCover(course),
  alt: course.name,
  courseId: course.id,
})))
</script>

<template>
  <div class="course-dome-gallery">
    <div
      class="course-dome-gallery__scene"
      aria-hidden="true"
    >
      <DomeGallery
        :images="images"
        :fit="0.64"
        fit-basis="min"
        :min-radius="360"
        :pad-factor="0.06"
        :max-vertical-rotation-deg="8"
        :drag-sensitivity="18"
        :enlarge-transition-ms="260"
        :segments="35"
        :drag-dampening="0.5"
        opened-image-width="180px"
        opened-image-height="180px"
        image-border-radius="var(--workspace-control-radius)"
        opened-image-border-radius="var(--workspace-panel-radius)"
        overlay-blur-color="var(--kg-workbench-background)"
        :grayscale="false"
        @select="emit('select', $event)"
      />
    </div>

    <div
      class="course-dome-gallery__course-list"
      role="group"
      aria-label="选择当前课程"
    >
      <button
        v-for="course in courses"
        :key="course.id"
        type="button"
        :aria-pressed="selectedId === course.id"
        @click="emit('select', course.id)"
      >
        <span>{{ course.code || '课程' }}</span>
        <strong>{{ course.name }}</strong>
      </button>
    </div>
  </div>
</template>
