<script setup lang="ts">
import type { PrimitiveProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import type { ButtonVariants } from './buttonVariants'
import { Primitive } from 'reka-ui'
import { vSmoothCorner } from '@/directives/smoothCorner'
import { cn } from '@/lib/utils'
import { useMotionFeedback } from '@/design/useMotionFeedback'
import { buttonVariants } from './buttonVariants'

interface Props extends PrimitiveProps {
  variant?: ButtonVariants['variant']
  size?: ButtonVariants['size']
  shape?: ButtonVariants['shape']
  class?: HTMLAttributes['class']
  motionFeedback?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  as: 'button',
  motionFeedback: true,
})

const feedback = useMotionFeedback()
</script>

<template>
  <Primitive
    v-smooth-corner
    data-slot="button"
    :data-variant="variant"
    :data-size="size"
    :data-shape="shape"
    :as="as"
    :as-child="asChild"
    :class="cn(buttonVariants({ variant, size, shape }), props.class)"
    @pointerleave="props.motionFeedback && feedback.pointerLeave($event)"
    @pointerdown="props.motionFeedback && feedback.pointerDown($event)"
    @pointerup="props.motionFeedback && feedback.pointerUp($event)"
    @pointercancel="props.motionFeedback && feedback.pointerCancel($event)"
    @keydown="props.motionFeedback && feedback.keyDown($event)"
    @keyup="props.motionFeedback && feedback.keyUp($event)"
    @blur="props.motionFeedback && feedback.blur($event)"
  >
    <slot />
  </Primitive>
</template>
