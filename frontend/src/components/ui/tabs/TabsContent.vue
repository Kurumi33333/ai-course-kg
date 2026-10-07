<script setup lang="ts">
import type { TabsContentProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { TabsContent } from "reka-ui"
import { cn } from "@/lib/utils"
import MotionSurface from "@/components/motion/MotionSurface.vue"

const props = defineProps<TabsContentProps & { class?: HTMLAttributes["class"] }>()

const delegatedProps = reactiveOmit(props, "class", "asChild")
</script>

<template>
  <TabsContent
    data-slot="tabs-content"
    :as-child="true"
    :class="cn('flex-1 outline-none', props.class)"
    v-bind="delegatedProps"
  >
    <MotionSurface kind="tab">
      <slot />
    </MotionSurface>
  </TabsContent>
</template>
