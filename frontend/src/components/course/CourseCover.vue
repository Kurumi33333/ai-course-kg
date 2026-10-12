<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { BookText } from '@/components/icons/lucide-motion-adapter'
import type { Course } from '../../types'
import { resolveCourseCover } from '@/lib/courseCover'

const props = withDefaults(defineProps<{
  course: Course
  loading?: 'lazy' | 'eager'
}>(), {
  loading: 'lazy',
})
const imageFailed = ref(false)

const fallbackSrc = computed(() => resolveCourseCover(props.course))
const imageSrc = ref('')

function resetImage() {
  imageFailed.value = false
  imageSrc.value = resolveCourseCover(props.course)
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
    class="relative size-full overflow-hidden rounded-md bg-muted flex items-center justify-center"
    aria-hidden="true"
  >
    <img
      v-if="imageSrc && !imageFailed"
      :src="imageSrc"
      :alt="props.course.name || '课程封面'"
      :loading="props.loading"
      class="size-full object-cover"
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
      <BookText class="size-8 stroke-[1.5]" />
      <span class="text-xs font-medium">{{ props.course.code || 'COURSE' }}</span>
    </div>
  </div>
</template>
