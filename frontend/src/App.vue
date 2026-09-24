<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import DashboardSkeleton from '@/components/dashboard/DashboardSkeleton.vue'
import GlassBubbleCanvas from '@/components/dashboard/GlassBubbleCanvas.vue'
import LoadingState from '@/components/primitives/LoadingState.vue'
import { dashboardHomeDesign } from '@/design/tokens'
import { useTheme } from '@/composables/useTheme'
import { router } from '@/router'
import { useAuthStore } from '@/stores/auth.store'
import { useCourseStore } from '@/stores/course.store'
import { Spinner } from '@/components/ui/spinner'

const route = useRoute()
const auth = useAuthStore()
const courseStore = useCourseStore()
const theme = useTheme()
const bootstrapping = ref(true)
const bubbleTheme = computed(() => theme.isDark.value ? 'dark' : 'light')
const isDashboardPath = computed(() => (
  route.path === '/dashboard'
  || (typeof window !== 'undefined' && window.location.pathname === '/dashboard')
))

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
  <div
    v-if="!bootstrapping"
    class="app-canvas-scene"
    aria-hidden="true"
  >
    <div class="app-canvas-scene__glow" />
    <div class="app-canvas-scene__bubble">
      <GlassBubbleCanvas
        class="h-full w-full"
        :show-typography="isDashboardPath"
        :theme="bubbleTheme"
        :visual-scale="dashboardHomeDesign.heroBubbleScale"
      />
    </div>
  </div>
  <div
    v-if="bootstrapping"
    class="flex min-h-screen items-center justify-center bg-background"
    aria-busy="true"
    aria-label="正在准备工作台"
    role="status"
  >
    <Spinner
      class="size-6 text-muted-foreground"
      aria-hidden="true"
    />
    <span class="sr-only">正在准备工作台...</span>
  </div>
  <template v-else>
    <AppLayout
      v-if="!route.meta.public && !route.meta.reference"
      :hide-top-search="!!route.meta.hideTopSearch"
    >
      <RouterView
        v-slot="{ Component }"
        :key="route.path"
      >
        <template v-if="Component">
          <component :is="Component" />
        </template>

        <div
          v-else
          class="workspace-page app-route-loading"
          aria-busy="true"
          aria-label="正在打开页面"
        >
          <DashboardSkeleton v-if="isDashboardPath" />
          <LoadingState
            v-else
            label="正在打开页面..."
          />
        </div>
      </RouterView>
    </AppLayout>
    <RouterView v-else />
  </template>
</template>
