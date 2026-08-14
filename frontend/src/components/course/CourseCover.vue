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
  'UIQA-ML': '/images/course-machine-learning.jpg',
  'UIQA-NET': '/images/course-computer-networks.jpg',
  'UIQA-DB': '/images/course-database-principles.jpg',
  'UIQA-OS': '/images/course-operating-systems.jpg',
}

function resolveCover(course: Course): string {
  const url = course.cover_url || ''
  const code = (course.code || '').toUpperCase()
  const name = (course.name || '').toLowerCase()

  const isOldGenericDefault = (url === '/images/course-ai-foundations.jpg' || url === '/images/course-data-structures.jpg')
    && code !== 'UIQA-AI' && code !== 'UIQA-DS'

  if (url && !isOldGenericDefault) {
    return url
  }

  if (fallbackByCode[code]) {
    return fallbackByCode[code]
  }

  if (code.includes('AI') || name.includes('人工智') || name.includes('ai')) {
    return '/images/course-ai-foundations.jpg'
  }
  if (code.includes('DS') || name.includes('数据结构')) {
    return '/images/course-data-structures.jpg'
  }
  if (code.includes('ML') || name.includes('机器学')) {
    return '/images/course-machine-learning.jpg'
  }
  if (code.includes('NET') || name.includes('网络')) {
    return '/images/course-computer-networks.jpg'
  }
  if (code.includes('DB') || name.includes('数据库')) {
    return '/images/course-database-principles.jpg'
  }
  if (code.includes('OS') || name.includes('操作')) {
    return '/images/course-operating-systems.jpg'
  }

  return '/images/course-ai-foundations.jpg'
}

const fallbackSrc = computed(() => resolveCover(props.course))
const imageSrc = ref('')

function resetImage() {
  imageFailed.value = false
  imageSrc.value = resolveCover(props.course)
}

function handleImageError() {
  const fallback = fallbackSrc.value
  if (imageSrc.value !== fallback) {
    imageSrc.value = fallback
    return
  }
  imageFailed.value = true
}

watch(
  () => [props.course.id, props.course.cover_url, props.course.code, props.course.name],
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
      :alt="props.course.name || '课程封面'"
      loading="lazy"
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
  border-radius: var(--kg-radius-md, 8px);
}

.course-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center center;
  transition: transform 0.3s ease;
}

.course-cover:hover img {
  transform: scale(1.03);
}
</style>
