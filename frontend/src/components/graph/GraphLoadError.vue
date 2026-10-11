<script setup lang="ts">
import ErrorState from '../primitives/ErrorState.vue'

defineOptions({ inheritAttrs: false })

function reloadPage() {
  window.location.reload()
}
</script>

<template>
  <ErrorState
    class="graph-loading-error"
    title="图谱加载失败"
    message="图谱组件无法加载，请重试。"
    show-retry
    @retry="reloadPage"
  />
</template>
