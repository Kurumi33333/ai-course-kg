<script setup lang="ts">
import type { PrimitiveProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import type { ButtonVariants } from '@/components/ui/button'
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import { GlassMode, LiquidGlass, type FragmentShaderType } from '@wxperia/liquid-glass-vue'
import { cn } from '@/lib/utils'

export interface LiquidButtonProps extends /* @vue-ignore */ PrimitiveProps {
  as?: PrimitiveProps['as']
  asChild?: PrimitiveProps['asChild']
  type?: 'button' | 'submit' | 'reset'
  variant?: ButtonVariants['variant']
  size?: ButtonVariants['size']
  shape?: ButtonVariants['shape']
  class?: HTMLAttributes['class']
  disabled?: boolean

  // Forward the official @wxperia/liquid-glass-vue parameters.
  displacementScale?: number
  blurAmount?: number
  saturation?: number
  aberrationIntensity?: number
  elasticity?: number
  cornerRadius?: number
  mode?: GlassMode | 'standard' | 'polar' | 'prominent' | 'shader'
  effect?: FragmentShaderType
  overLight?: boolean
  interactive?: boolean
  padding?: string
}

const props = withDefaults(defineProps<LiquidButtonProps>(), {
  as: 'button',
  type: 'button',
  variant: 'default',
  size: 'default',
  shape: 'pill',
  disabled: false,

  // Match the official LiquidGlass defaults.
  displacementScale: 70,
  blurAmount: 0.0625,
  saturation: 140,
  aberrationIntensity: 2,
  elasticity: 0.15,
  cornerRadius: 999,
  mode: GlassMode.standard,
  effect: 'liquidGlass',
  overLight: false,
  interactive: true,
  padding: '0',
})

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

const resolvedVariant = computed<ButtonVariants['variant']>(() => {
  if (props.variant === 'default') {
    return 'ghost'
  }
  return props.variant
})

const resolvedMode = computed<GlassMode>(() => {
  const hasWorker = typeof window !== 'undefined' && typeof window.Worker !== 'undefined'
  const rawMode = props.mode
  const requestedMode = typeof rawMode === 'string'
    ? GlassMode[rawMode as keyof typeof GlassMode] || GlassMode.standard
    : rawMode

  // The official shader mode requires a browser Worker; use its documented
  // standard mode fallback in SSR and jsdom environments.
  if (!hasWorker && requestedMode === GlassMode.shader) {
    return GlassMode.standard
  }

  return requestedMode
})

const resolvedElasticity = computed(() => (props.interactive ? props.elasticity : 0))

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault()
    event.stopPropagation()
    return
  }
  emit('click', event)
}
</script>

<template>
  <div
    class="liquid-button-root inline-flex items-center justify-center relative overflow-visible select-none [corner-shape:round]"
    :class="[
      disabled ? 'pointer-events-none opacity-50 cursor-not-allowed' : interactive ? 'cursor-pointer' : '',
      props.class,
    ]"
    :data-disabled="disabled ? '' : undefined"
  >
    <!-- Official LiquidGlass owns refraction, blur, interaction, and highlights. -->
    <LiquidGlass
      class="liquid-glass-surface w-full h-full"
      :style="{ position: 'absolute', top: '50%', left: '50%' }"
      :displacement-scale="displacementScale"
      :blur-amount="blurAmount"
      :saturation="saturation"
      :aberration-intensity="aberrationIntensity"
      :elasticity="resolvedElasticity"
      :corner-radius="cornerRadius"
      :padding="padding"
      :mode="resolvedMode"
      :effect="effect"
      :over-light="overLight"
    >
      <Button
        :type="type"
        :as="as"
        :as-child="asChild"
        :variant="resolvedVariant"
        :size="size"
        shape="pill"
        :disabled="disabled"
        tabindex="0"
        :class="cn(
          'liquid-inner-button',
          '!bg-transparent hover:!bg-transparent active:!bg-transparent',
          '!border-0 !shadow-none',
          'w-full h-full rounded-full [corner-shape:round]',
          'active:scale-100',
          'text-foreground',
          'relative z-10'
        )"
        @click="handleClick"
      >
        <slot />
      </Button>
    </LiquidGlass>
  </div>
</template>

<style scoped>
.liquid-button-root {
  vertical-align: middle;
  border-radius: var(--kg-apple-radius-pill);
  corner-shape: round;
}

.liquid-button-root :deep(.glass) {
  border-radius: var(--kg-apple-radius-pill);
  corner-shape: round;
}

.liquid-button-root :deep(.glass > div) {
  color: inherit;
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
  text-shadow: none !important;
}

.liquid-button-root :deep(.liquid-inner-button) {
  color: var(--foreground);
}

.liquid-button-root :deep(.liquid-inner-button),
.liquid-button-root :deep(.liquid-inner-button *) {
  text-shadow: none !important;
}
</style>
