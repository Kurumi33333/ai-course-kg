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
    <RouterView v-slot="{ Component, route: currentRoute }">
      <Transition
        name="page-fade"
        mode="out-in"
        :duration="150"
      >
        <component
          :is="Component"
          :key="currentRoute.path"
        />
      </Transition>
    </RouterView>
  </AppLayout>
  <RouterView v-else />
</template>

<style>
.page-fade-enter-active {
  transition: opacity 0.15s cubic-bezier(0.16, 1, 0.3, 1);
}
.page-fade-leave-active {
  transition: opacity 0.08s cubic-bezier(0.16, 1, 0.3, 1);
}
.page-fade-enter-from,
.page-fade-leave-to {
  opacity: 0;
}
</style>

