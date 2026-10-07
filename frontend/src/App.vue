<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import RouteMotionView from '@/components/motion/RouteMotionView.vue'
import { router } from '@/router'
import { useAuthStore } from '@/stores/auth.store'
import { useCourseStore } from '@/stores/course.store'
import LoadingState from '@/components/primitives/LoadingState.vue'

const route = useRoute()
const auth = useAuthStore()
const courseStore = useCourseStore()
const bootstrapping = ref(true)


async function initializeApp() {
  try {
    await router.isReady()
    const currentRoute = route
    if (auth.isAuthenticated && !currentRoute.meta.public && !currentRoute.meta.reference) {
      try {
        await courseStore.ensureAllCoursesLoaded()
      } catch {
        // Page-level states own the retry and error presentation.
      }
    }
  } finally {
    bootstrapping.value = false
  }
}

void initializeApp()
</script>

<template>
  <LoadingState
    v-if="bootstrapping"
    placement="viewport"
    label="正在准备工作台"
  />
  <template v-else>
    <AppLayout
      v-if="!route.meta.public && !route.meta.reference"
      :hide-top-search="!!route.meta.hideTopSearch"
    >
      <RouteMotionView />
    </AppLayout>
    <RouteMotionView v-else />
  </template>
</template>
