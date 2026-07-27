<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import Pressable from '../motion/Pressable.vue'
import AppAvatar from './AppAvatar.vue'

defineProps<{
  to: RouteLocationRaw
  name: string
  label: string
}>()
</script>

<template>
  <Pressable mode="iconButton">
    <RouterLink
      class="app-avatar-link"
      :to="to"
      :aria-label="label"
    >
      <AppAvatar :name="name" />
    </RouterLink>
  </Pressable>
</template>
