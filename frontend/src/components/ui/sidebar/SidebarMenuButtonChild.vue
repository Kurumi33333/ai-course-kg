<script setup lang="ts">
import type { PrimitiveProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import type { SidebarMenuButtonVariants } from "./sidebarVariants"
import { Primitive } from "reka-ui"
import { cn } from "@/lib/utils"
import { sidebarMenuButtonVariants } from "./sidebarVariants"
import { vSmoothCorner } from "@/directives/smoothCorner"
import { useMotionFeedback } from "@/design/useMotionFeedback"

export interface SidebarMenuButtonProps extends PrimitiveProps {
  variant?: SidebarMenuButtonVariants["variant"]
  size?: SidebarMenuButtonVariants["size"]
  isActive?: boolean
  class?: HTMLAttributes["class"]
}

const props = withDefaults(defineProps<SidebarMenuButtonProps>(), {
  as: "button",
  variant: "default",
  size: "default",
})
const motionFeedback = useMotionFeedback()
</script>

<template>
  <Primitive
    v-smooth-corner
    data-slot="sidebar-menu-button"
    data-sidebar="menu-button"
    :data-size="size"
    :data-active="isActive"
    :class="cn(sidebarMenuButtonVariants({ variant, size }), props.class)"
    :as="as"
    :as-child="asChild"
    v-bind="$attrs"
    @pointerleave="motionFeedback.pointerLeave"
    @pointerdown="motionFeedback.pointerDown"
    @pointerup="motionFeedback.pointerUp"
    @pointercancel="motionFeedback.pointerCancel"
    @keydown="motionFeedback.keyDown"
    @keyup="motionFeedback.keyUp"
    @blur="motionFeedback.blur"
  >
    <slot />
  </Primitive>
</template>
