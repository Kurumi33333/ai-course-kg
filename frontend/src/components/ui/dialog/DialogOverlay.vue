<script setup lang="ts">
import type { DialogOverlayProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { DialogOverlay } from "reka-ui"
import { cn } from "@/lib/utils"
import MotionSurface from "@/components/motion/MotionSurface.vue"

const props = defineProps<DialogOverlayProps & { class?: HTMLAttributes["class"] }>()

const delegatedProps = reactiveOmit(props, "class")
</script>

<template>
  <DialogOverlay
    data-slot="dialog-overlay"
    v-bind="delegatedProps"
    :as-child="true"
    :class="cn('fixed inset-0 z-50 bg-black/75', props.class)"
  >
    <MotionSurface kind="overlay" presence>
      <slot />
    </MotionSurface>
  </DialogOverlay>
</template>
