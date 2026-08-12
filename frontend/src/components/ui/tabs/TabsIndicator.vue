<script setup lang="ts">
import type { TabsIndicatorProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { TabsIndicator } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps<TabsIndicatorProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')
</script>

<template>
  <TabsIndicator
    data-slot="tabs-indicator"
    v-bind="delegatedProps"
    :class="cn('pointer-events-none', props.class)"
  >
    <slot />
  </TabsIndicator>
</template>
