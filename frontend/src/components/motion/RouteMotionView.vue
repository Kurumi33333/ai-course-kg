<script setup lang="ts">
import { nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import LoadingState from '@/components/primitives/LoadingState.vue'
import { usePageEntryMotion } from '@/composables/usePageEntryMotion'

const route = useRoute()
const { scope, enter, reset } = usePageEntryMotion()

function routeRecordKey() {
  return route.matched.map((record) => record.path).join('|')
}

watch(routeRecordKey, async (key, previousKey) => {
  if (!previousKey || key === previousKey) return
  const path = route.path
  const element = scope.value as HTMLElement | undefined
  if (!element) return

  reset(element)

  await nextTick()
  if (!element.isConnected || routeRecordKey() !== key) return

  // The dashboard animates its ready content after data loads; don't spend this transition on its loader.
  if (path === '/dashboard') return
  enter(element)
}, { flush: 'sync' })
</script>

<template>
  <div
    ref="scope"
    class="app-route-transition-stage"
  >
    <RouterView v-slot="{ Component }">
      <component
        :is="Component"
        v-if="Component"
      />
      <LoadingState
        v-else
        placement="page"
        label="正在打开页面"
      />
    </RouterView>
  </div>
</template>

<style scoped>
.app-route-transition-stage {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 0;
  flex: 1 1 auto;
}
</style>
