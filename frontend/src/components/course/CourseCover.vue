<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IconBook } from '@tabler/icons-vue'
import type { Course } from '../../types'

const props = defineProps<{ course: Course }>()
const imageFailed = ref(false)

const fallbackByCode: Record<string, string> = {
  'UIQA-AI': '/images/course-ai-foundations-v2.png',
  'UIQA-DS': '/images/course-data-structures-v2.png',
  'UIQA-ML': '/images/course-machine-learning-v2.png',
  'UIQA-NET': '/images/course-computer-networks-v2.png',
  'UIQA-DB': '/images/course-database-principles-v2.png',
  'UIQA-OS': '/images/course-operating-systems-v2.png',
}

// Keep the retired paths as migration markers for courses persisted with the old assets.
const retiredDefaultCovers = new Set([
  '/images/course-ai-foundations.jpg',
  '/images/course-data-structures.jpg',
  '/images/course-machine-learning.jpg',
  '/images/course-computer-networks.jpg',
  '/images/course-database-principles.jpg',
  '/images/course-operating-systems.jpg',
])

const generatedCoverPaths = new Set(Object.values(fallbackByCode))

function resolveCover(course: Course): string {
  const url = course.cover_url || ''
  const code = (course.code || '').toUpperCase()
  const name = (course.name || '').toLowerCase()

  const isBundledCover = retiredDefaultCovers.has(url) || generatedCoverPaths.has(url)

  if (url && !isBundledCover) {
    return url
  }

  if (fallbackByCode[code]) {
    return fallbackByCode[code]
  }

  if (code.includes('AI') || name.includes('人工智') || name.includes('ai')) {
    return '/images/course-ai-foundations-v2.png'
  }
  if (code.includes('DS') || name.includes('数据结构')) {
    return '/images/course-data-structures-v2.png'
  }
  if (code.includes('ML') || name.includes('机器学')) {
    return '/images/course-machine-learning-v2.png'
  }
  if (code.includes('NET') || name.includes('网络')) {
    return '/images/course-computer-networks-v2.png'
  }
  if (code.includes('DB') || name.includes('数据库')) {
    return '/images/course-database-principles-v2.png'
  }
  if (code.includes('OS') || name.includes('操作')) {
    return '/images/course-operating-systems-v2.png'
  }

  return '/images/course-ai-foundations-v2.png'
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
  <div
    class="relative size-full overflow-hidden rounded-(--kg-apple-radius-control) bg-muted flex items-center justify-center"
    aria-hidden="true"
  >
    <img
      v-if="imageSrc && !imageFailed"
      :src="imageSrc"
      :alt="props.course.name || '课程封面'"
      loading="lazy"
      class="size-full object-cover transition-transform duration-300 group-hover:scale-104"
      @error="handleImageError"
    >
    <div
      v-if="imageSrc && !imageFailed"
      class="absolute inset-0 bg-linear-to-t from-black/50 via-black/10 to-black/30 pointer-events-none"
    />
    <div
      v-else
      class="flex flex-col items-center justify-center gap-2 text-muted-foreground p-6 text-center"
    >
      <IconBook class="size-8 stroke-[1.5]" />
      <span class="text-xs font-mono font-medium">{{ props.course.code || 'COURSE' }}</span>
    </div>
  </div>
</template>
