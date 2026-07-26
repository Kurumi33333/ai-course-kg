<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import Pressable from '../motion/Pressable.vue'

defineProps<{
  to: RouteLocationRaw
  src: string
  label: string
}>()
</script>

<template>
  <Pressable mode="iconButton">
    <RouterLink class="app-avatar-link" :to="to" :aria-label="label">
      <img :src="src" alt="" />
    </RouterLink>
  </Pressable>
</template>
