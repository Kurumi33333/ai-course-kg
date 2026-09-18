<script setup lang="ts">
import { useRoute } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'

const route = useRoute()
</script>

<template>
  <AppLayout
    v-if="!route.meta.public && !route.meta.reference"
    :hide-top-search="!!route.meta.hideTopSearch"
  >
    <RouterView :key="route.path" />
  </AppLayout>
  <RouterView v-else />
</template>

