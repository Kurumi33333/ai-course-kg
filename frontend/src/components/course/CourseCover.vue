<script setup lang="ts">
import { ref, watch } from 'vue'
import AppIcon from '../primitives/AppIcon.vue'

const props = defineProps<{ src?: string | null }>()
const imageFailed = ref(false)

watch(
  () => props.src,
  () => {
    imageFailed.value = false
  },
)
</script>

<template>
  <span
    class="course-cover"
    aria-hidden="true"
  >
    <img
      v-if="src && !imageFailed"
      :src="src"
      alt=""
      @error="imageFailed = true"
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
  color: var(--kg-primary);
  background: var(--kg-primary-soft);
}

.course-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
