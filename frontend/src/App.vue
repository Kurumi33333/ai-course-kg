<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import RouteMotionView from '@/components/motion/RouteMotionView.vue'
import { router } from '@/router'
import LoadingState from '@/components/primitives/LoadingState.vue'

const route = useRoute()
const bootstrapping = ref(true)

async function initializeApp() {
  try {
    await router.isReady()
  } catch {
    // RouteMotionView renders the navigation recovery state.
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
    >
      <RouteMotionView />
    </AppLayout>
    <RouteMotionView v-else />
  </template>
</template>
