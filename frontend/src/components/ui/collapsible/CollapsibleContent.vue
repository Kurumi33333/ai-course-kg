<script setup lang="ts">
import type { CollapsibleContentProps } from "reka-ui"
import { reactiveOmit } from "@vueuse/core"
import { CollapsibleContent } from "reka-ui"
import MotionSurface from "@/components/motion/MotionSurface.vue"

const props = defineProps<CollapsibleContentProps>()
const delegatedProps = reactiveOmit(props, "asChild")
</script>

<template>
  <CollapsibleContent
    data-slot="collapsible-content"
    :as-child="true"
    v-bind="delegatedProps"
  >
    <MotionSurface kind="collapsible" presence>
      <slot />
    </MotionSurface>
  </CollapsibleContent>
</template>
