<script setup lang="ts">
import { nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import LoadingState from '@/components/primitives/LoadingState.vue'
import ErrorState from '@/components/primitives/ErrorState.vue'
import { usePageEntryMotion } from '@/composables/usePageEntryMotion'
import { routePaths } from '@/lib/routes'
import { routeLoadError } from '@/router'

const route = useRoute()
const { scope, enter, reset } = usePageEntryMotion()

function reloadPage() {
  window.location.reload()
}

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
  if (path === routePaths.dashboard) return
  enter(element)
}, { flush: 'sync' })
</script>

<template>
  <div
    ref="scope"
    class="app-route-transition-stage"
  >
    <ErrorState
      v-if="routeLoadError"
      class="m-auto w-full max-w-xl"
      title="页面打开失败"
      message="页面资源暂时无法加载，请检查前端服务状态后重试。"
      retry-label="重新加载"
      show-retry
      @retry="reloadPage"
    />
    <RouterView v-slot="{ Component }">
      <template v-if="!routeLoadError">
        <component
          :is="Component"
          v-if="Component"
        />
        <LoadingState
          v-else
          placement="page"
          label="正在打开页面"
        />
      </template>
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
