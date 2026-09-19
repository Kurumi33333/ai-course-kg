<script setup lang="ts">
import type { PrimitiveProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import type { ButtonVariants } from '@/components/ui/button'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { GlassContainer, GlassMode, type FragmentShaderType } from '@wxperia/liquid-glass-vue'
import { cn } from '@/lib/utils'
import { useTheme } from '@/composables/useTheme'

export interface LiquidButtonProps extends /* @vue-ignore */ PrimitiveProps {
  type?: 'button' | 'submit' | 'reset'
  variant?: ButtonVariants['variant']
  size?: ButtonVariants['size']
  shape?: ButtonVariants['shape']
  class?: HTMLAttributes['class']
  disabled?: boolean

  // LiquidGlass parameters (Apple-style defaults)
  displacementScale?: number
  blurAmount?: number
  saturation?: number
  aberrationIntensity?: number
  elasticity?: number
  cornerRadius?: number
  mode?: GlassMode | 'standard' | 'polar' | 'prominent' | 'shader'
  effect?: FragmentShaderType
  overLight?: boolean
}

const props = withDefaults(defineProps<LiquidButtonProps>(), {
  as: 'button',
  type: 'button',
  variant: 'default',
  size: 'default',
  shape: 'pill',
  disabled: false,

  // Restrained, premium baseline
  displacementScale: 56,
  blurAmount: 0.08,
  saturation: 130,
  aberrationIntensity: 1.6,
  elasticity: 0.28,
  cornerRadius: 999,
  mode: GlassMode.shader,
  effect: 'liquidGlass',
  overLight: undefined,
})

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

const { isDark } = useTheme()

const resolvedOverLight = computed(() => {
  if (typeof props.overLight === 'boolean') {
    return props.overLight
  }
  return !isDark.value
})

const resolvedVariant = computed<ButtonVariants['variant']>(() => {
  if (props.variant === 'default') {
    return 'ghost'
  }
  return props.variant
})

const rootRef = ref<HTMLDivElement>()
const isHovered = ref(false)
const isActive = ref(false)
const mouseOffset = ref({ x: 0, y: 0 })
const elementSize = ref({ width: 120, height: 36 })

const computedMode = computed<GlassMode>(() => {
  const hasWorker = typeof window !== 'undefined' && typeof window.Worker !== 'undefined'
  const rawMode = props.mode
  const isShader = String(rawMode) === 'shader'
  if (!hasWorker && isShader) {
    return GlassMode.standard
  }
  if (typeof rawMode === 'string') {
    return GlassMode[rawMode as keyof typeof GlassMode] || (rawMode as GlassMode)
  }
  return rawMode
})

function handleMouseMove(e: MouseEvent) {
  if (props.disabled || !rootRef.value) return
  const rect = rootRef.value.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return

  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  const offsetX = ((e.clientX - centerX) / (rect.width / 2)) * 50
  const offsetY = ((e.clientY - centerY) / (rect.height / 2)) * 50
  mouseOffset.value = {
    x: Math.max(-50, Math.min(50, offsetX)),
    y: Math.max(-50, Math.min(50, offsetY)),
  }
}

function handleMouseEnter() {
  if (props.disabled) return
  isHovered.value = true
}

function handleMouseLeave() {
  isHovered.value = false
  isActive.value = false
  mouseOffset.value = { x: 0, y: 0 }
}

function handleMouseDown() {
  if (props.disabled) return
  isActive.value = true
}

function handleMouseUp() {
  isActive.value = false
}

let resizeObserver: ResizeObserver | null = null
onMounted(() => {
  if (rootRef.value) {
    const updateSize = () => {
      if (rootRef.value) {
        const rect = rootRef.value.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) {
          elementSize.value = {
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          }
        }
      }
    }
    updateSize()
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateSize)
      resizeObserver.observe(rootRef.value)
    }
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})

const transformStyle = computed(() => {
  if (props.disabled) return 'none'
  if (isActive.value) return 'scale(0.96)'
  if (!isHovered.value) return 'scale(1)'

  const intensity = props.elasticity * 0.15
  const normX = mouseOffset.value.x / 50
  const normY = mouseOffset.value.y / 50
  const scaleX = 1 + Math.abs(normX) * intensity - Math.abs(normY) * intensity * 0.5
  const scaleY = 1 + Math.abs(normY) * intensity - Math.abs(normX) * intensity * 0.5
  const transX = normX * props.elasticity * 4
  const transY = normY * props.elasticity * 4
  return `translate(${transX}px, ${transY}px) scale(${scaleX}, ${scaleY})`
})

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
    ref="rootRef"
    class="liquid-button-root inline-flex items-center justify-center relative isolate overflow-visible select-none [corner-shape:round]"
    :class="[
      disabled ? 'pointer-events-none opacity-50 cursor-not-allowed' : 'cursor-pointer',
      props.class,
    ]"
    :style="{
      transform: transformStyle,
      transition: 'transform 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
    }"
    :data-disabled="disabled ? '' : undefined"
    @mousemove="handleMouseMove"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    @mousedown="handleMouseDown"
    @mouseup="handleMouseUp"
  >
    <!-- 1. Refraction & Blur Engine -->
    <GlassContainer
      class="w-full h-full"
      :displacement-scale="displacementScale"
      :blur-amount="blurAmount"
      :saturation="saturation"
      :aberration-intensity="aberrationIntensity"
      :corner-radius="cornerRadius"
      padding="0"
      :mode="computedMode"
      :effect="effect"
      :over-light="resolvedOverLight"
      :glass-size="elementSize"
      :mouse-offset="mouseOffset"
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
          'rounded-full [corner-shape:round]',
          'active:scale-100',
          'text-foreground',
          'relative z-10'
        )"
        @click="handleClick"
      >
        <slot />
      </Button>
    </GlassContainer>

    <!-- 2. Apple Specular Highlight Border (Screen Layer) -->
    <span
      class="liquid-specular-screen"
      :style="{
        borderRadius: `${cornerRadius}px`,
        background: `linear-gradient(${135 + mouseOffset.x * 1.2}deg, rgba(255, 255, 255, 0.0) 0%, rgba(255, 255, 255, ${0.15 + Math.abs(mouseOffset.x) * 0.006}) 33%, rgba(255, 255, 255, ${0.45 + Math.abs(mouseOffset.x) * 0.008}) 66%, rgba(255, 255, 255, 0.0) 100%)`,
      }"
    />

    <!-- 3. Apple Specular Highlight Border (Overlay Layer) -->
    <span
      class="liquid-specular-overlay"
      :style="{
        borderRadius: `${cornerRadius}px`,
        background: `linear-gradient(${135 + mouseOffset.x * 1.2}deg, rgba(255, 255, 255, 0.0) 0%, rgba(255, 255, 255, ${0.28 + Math.abs(mouseOffset.x) * 0.006}) 33%, rgba(255, 255, 255, ${0.55 + Math.abs(mouseOffset.x) * 0.008}) 66%, rgba(255, 255, 255, 0.0) 100%)`,
      }"
    />

    <!-- 4. Interactive Specular Radial Glow Sheen -->
    <div
      class="liquid-specular-glow"
      :style="{
        borderRadius: `${cornerRadius}px`,
        opacity: isHovered || isActive ? (isActive ? 0.6 : 0.35) : 0,
        backgroundImage: `radial-gradient(circle at ${50 + mouseOffset.x * 0.4}% ${30 + mouseOffset.y * 0.4}%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0) 65%)`,
      }"
    />
  </div>
</template>

<style scoped>
.liquid-button-root {
  vertical-align: middle;
  border-radius: 9999px;
  corner-shape: round;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--border) 80%, transparent), 0 1px 2px rgba(0, 0, 0, 0.04);
}

.liquid-button-root :deep(.glass) {
  border-radius: 9999px;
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

.liquid-specular-screen,
.liquid-specular-overlay,
.liquid-specular-glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: 9999px;
  corner-shape: round;
  z-index: 2;
}

.liquid-specular-screen {
  mix-blend-mode: screen;
  opacity: 0.22;
  padding: 1.5px;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.4) inset, 0 1px 3px rgba(255, 255, 255, 0.2) inset;
  transition: opacity 0.2s ease-out;
}

.liquid-specular-overlay {
  mix-blend-mode: overlay;
  padding: 1.5px;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.4) inset, 0 1px 3px rgba(255, 255, 255, 0.2) inset;
  transition: opacity 0.2s ease-out;
}

.liquid-specular-glow {
  mix-blend-mode: overlay;
  transition: opacity 0.25s ease-out;
}
</style>
