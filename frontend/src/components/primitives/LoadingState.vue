<script setup lang="ts">
import { useAttrs } from 'vue'
import { Spinner } from '@/components/ui/spinner'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  label?: string
  placement?: 'page' | 'viewport' | 'inline'
}>(), {
  label: '加载中',
  placement: 'inline',
})

const attrs = useAttrs()
</script>

<template>
  <Teleport
    to="#app"
    :disabled="props.placement !== 'page'"
  >
    <div
      v-bind="attrs"
      class="loading-state"
      :class="`loading-state--${props.placement}`"
      role="status"
      aria-live="polite"
      :aria-label="props.label"
    >
      <Spinner
        class="size-6 text-foreground"
        aria-hidden="true"
      />
    </div>
  </Teleport>
</template>
