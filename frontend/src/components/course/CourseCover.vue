<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Course } from '../../types'
import { vSmoothCorner } from '../../directives/smoothCorner'
import AppIcon from '../primitives/AppIcon.vue'

const props = defineProps<{ course: Course }>()
const imageFailed = ref(false)
const fallbackByCode: Record<string, string> = {
  'UIQA-AI': '/images/course-ai-foundations.jpg',
  'UIQA-DS': '/images/course-data-structures.jpg',
  'UIQA-ML': '/images/course-ai-foundations.jpg',
  'UIQA-NET': '/images/course-data-structures.jpg',
  'UIQA-DB': '/images/course-data-structures.jpg',
  'UIQA-OS': '/images/course-data-structures.jpg',
}
const fallbackSrc = computed(() => fallbackByCode[props.course.code || ''] || '/images/course-ai-foundations.jpg')
const imageSrc = ref('')

function resetImage() {
  imageFailed.value = false
  imageSrc.value = props.course.cover_url || fallbackSrc.value
}

function handleImageError() {
  if (imageSrc.value !== fallbackSrc.value) {
    imageSrc.value = fallbackSrc.value
    return
  }
  imageFailed.value = true
}

watch(
  () => [props.course.id, props.course.cover_url, props.course.code],
  resetImage,
  { immediate: true },
)
</script>

<template>
  <span
    v-smooth-corner
    class="course-cover"
    aria-hidden="true"
  >
    <img
      v-if="imageSrc && !imageFailed"
      :src="imageSrc"
      alt=""
      @error="handleImageError"
    >
    <AppIcon
      v-else
      name="book"
    />
  </span>
</template>

<style scoped>
.course-cover {
  display: grid;
  place-items: center;
  overflow: hidden;
  color: var(--muted-foreground);
  background: var(--muted);
}

.course-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
