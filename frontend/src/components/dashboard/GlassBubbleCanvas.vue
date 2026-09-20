<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { BubbleEngine } from '../../lib/bubble/bubbleEngine'
import { dashboardHomeDesign } from '../../design/tokens'

const props = withDefaults(defineProps<{
  showTypography?: boolean
  theme?: 'light' | 'dark'
  mouseX?: number
  mouseY?: number
  visualScale?: number
}>(), {
  showTypography: true,
  theme: 'light',
  mouseX: 0,
  mouseY: 0,
  visualScale: 1,
})

const containerRef = ref<HTMLDivElement | null>(null)
const canvas2dRef = ref<HTMLCanvasElement | null>(null)
const sloganStyle = {
  '--bubble-slogan-shift-x': `${dashboardHomeDesign.heroBubbleSloganShift}px`,
  '--bubble-slogan-scale': dashboardHomeDesign.heroBubbleSloganScale,
}

let engine: BubbleEngine | null = null
let animationFrameId: number | null = null
const use2dFallback = ref(false)
let intersectionObserver: IntersectionObserver | null = null
let mediaQueryList: MediaQueryList | null = null
let motionChangeHandler: ((e: MediaQueryListEvent) => void) | null = null
let time = 0

let targetX = 0
let targetY = 0
let currentX = 0
let currentY = 0

watch(() => props.theme, (newTheme) => {
  engine?.setTheme(newTheme)
})

watch(() => [props.mouseX, props.mouseY], ([x, y]) => {
  targetX = x || 0
  targetY = y || 0
  if (engine && typeof x === 'number' && typeof y === 'number') {
    engine.updatePointer(x, y, true)
  }
})

function handlePointerMove(e: { clientX: number; clientY: number }, isHovering = true): void {
  // The attractor is based on the whole viewport, not the hero rectangle.
  // This keeps the interaction continuous while the pointer crosses cards,
  // whitespace, or the right rail.
  const viewportWidth = typeof window !== 'undefined'
    ? window.innerWidth || document.documentElement.clientWidth
    : 0
  const viewportHeight = typeof window !== 'undefined'
    ? window.innerHeight || document.documentElement.clientHeight
    : 0

  let ndcX: number
  let ndcY: number
  if (viewportWidth > 0 && viewportHeight > 0) {
    ndcX = (e.clientX / viewportWidth) * 2.0 - 1.0
    ndcY = -((e.clientY / viewportHeight) * 2.0 - 1.0)
  } else {
    const container = containerRef.value
    if (!container) return
    const rect = container.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) {
      engine?.updatePointer(0, 0, isHovering)
      return
    }
    ndcX = ((e.clientX - rect.left) / rect.width) * 2.0 - 1.0
    ndcY = -(((e.clientY - rect.top) / rect.height) * 2.0 - 1.0)
  }

  targetX = ndcX
  targetY = -ndcY
  if (engine) {
    engine.updatePointer(ndcX, ndcY, isHovering)
  }
}

function handlePointerLeave(): void {
  targetX = 0
  targetY = 0
  engine?.updatePointer(0, 0, false)
}

function pause(): void {
  engine?.pause()
}

function resume(): void {
  engine?.resume()
}

function getEngine(): BubbleEngine | null {
  return engine
}

function handleGlobalPointerMove(event: PointerEvent): void {
  if (event.pointerType === 'touch') return
  handlePointerMove(event, true)
}

function handleGlobalPointerOut(event: PointerEvent): void {
  if (!event.relatedTarget) handlePointerLeave()
}

function handleWindowBlur(): void {
  handlePointerLeave()
}

defineExpose({
  handlePointerMove,
  handlePointerLeave,
  pause,
  resume,
  getEngine,
})

function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const testCanvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
      (testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl')),
    )
  } catch {
    return false
  }
}

function initEngine() {
  const container = containerRef.value
  if (!container) return

  if (checkWebGLSupport()) {
    try {
      engine = new BubbleEngine({
        theme: props.theme,
        stiffness: 96,
        damping: 18,
        maxPull: 0.58,
        attractionStrength: 0.36,
        visualScale: props.visualScale,
      })
      engine.init(container)
      // Force created canvas to be strictly positioned within inset
      const createdCanvas = container.querySelector('canvas')
      if (createdCanvas) {
        createdCanvas.style.position = 'absolute'
        createdCanvas.style.top = '0'
        createdCanvas.style.left = '0'
        createdCanvas.style.width = '100%'
        createdCanvas.style.height = '100%'
      }
      return
    } catch {
      engine = null
    }
  }

  use2dFallback.value = true
  setupCanvas2D()
  render2D()
}

function setupCanvas2D() {
  const canvas = canvas2dRef.value
  const container = containerRef.value
  if (!canvas || !container) return

  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1
  const rect = container.getBoundingClientRect()
  const w = rect.width || 520
  const h = rect.height || 340
  canvas.width = w * dpr
  canvas.height = h * dpr
}

function render2D() {
  const canvas = canvas2dRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1
  const w = canvas.width / dpr
  const h = canvas.height / dpr

  currentX += (targetX - currentX) * 0.06
  currentY += (targetY - currentY) * 0.08
  time += 0.02
  const breath = Math.sin(time) * 0.03

  ctx.save()
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, w, h)

  const idleX = Math.sin(time * 0.42) * 4 + Math.sin(time * 0.18 + 1.1) * 1.5
  const idleY = Math.cos(time * 0.34) * 3 + Math.sin(time * 0.16 + 0.6) * 1.2
  const centerX = w * 0.58 + idleX + currentX * 12
  const centerY = h * 0.52 + idleY + currentY * 10
  const radius = Math.min(w, h) * (0.35 + breath)

  // 1. Cool cyan-violet atmospheric refraction. Keep it soft around the sphere
  // so the shader remains the source of the material, not a second hard halo.
  const glow = ctx.createRadialGradient(
    centerX - radius * 0.25, centerY - radius * 0.35, radius * 0.1,
    centerX, centerY, radius * 1.55,
  )
  glow.addColorStop(0, 'rgba(168, 222, 255, 0.16)')
  glow.addColorStop(0.3, 'rgba(151, 132, 255, 0.24)')
  glow.addColorStop(0.65, 'rgba(117, 203, 255, 0.22)')
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)')

  ctx.beginPath()
  ctx.arc(centerX, centerY, radius * 1.5, 0, Math.PI * 2)
  ctx.fillStyle = glow
  ctx.fill()

  // 2. Back half of orbital ring
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.rotate(-0.46 + currentX * 0.08)
  ctx.scale(1, 0.28)
  ctx.beginPath()
  ctx.arc(0, 0, radius * 1.45, Math.PI, Math.PI * 2)
  ctx.lineWidth = 2.2
  ctx.strokeStyle = 'rgba(199, 210, 254, 0.65)'
  ctx.stroke()
  ctx.restore()

  // 3. Translucent glass body: a cool blue/lavender core with a warm
  // upper-right reflection, closer to the reference than a single pastel blob.
  const body = ctx.createRadialGradient(
    centerX - radius * 0.34 + currentX * 10,
    centerY - radius * 0.28 + currentY * 10,
    radius * 0.06,
    centerX,
    centerY,
    radius,
  )
  body.addColorStop(0, 'rgba(185, 225, 255, 0.30)')
  body.addColorStop(0.25, 'rgba(128, 176, 255, 0.34)')
  body.addColorStop(0.62, 'rgba(139, 111, 245, 0.54)')
  body.addColorStop(1, 'rgba(72, 198, 255, 0.72)')

  ctx.beginPath()
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
  ctx.fillStyle = body
  ctx.fill()

  // Warm peach lobe in the upper-right quadrant.
  const warmLobe = ctx.createRadialGradient(
    centerX + radius * 0.34,
    centerY - radius * 0.40,
    radius * 0.02,
    centerX + radius * 0.18,
    centerY - radius * 0.16,
    radius * 0.86,
  )
  warmLobe.addColorStop(0, 'rgba(255, 193, 148, 0.34)')
  warmLobe.addColorStop(0.34, 'rgba(255, 215, 177, 0.18)')
  warmLobe.addColorStop(1, 'rgba(255, 223, 190, 0)')
  ctx.fillStyle = warmLobe
  ctx.fill()

  // Fresnel rim highlight
  ctx.lineWidth = 1.8
  const rim = ctx.createLinearGradient(
    centerX - radius, centerY - radius,
    centerX + radius, centerY + radius,
  )
  rim.addColorStop(0, 'rgba(172, 233, 255, 0.82)')
  rim.addColorStop(0.35, 'rgba(207, 190, 255, 0.78)')
  rim.addColorStop(0.7, 'rgba(117, 214, 255, 0.88)')
  rim.addColorStop(1, 'rgba(255, 255, 255, 0.76)')
  ctx.strokeStyle = rim
  ctx.stroke()

  // Broad top specular reflection, with a smaller crisp glint on top.
  ctx.save()
  ctx.translate(centerX - radius * 0.36 + currentX * 8, centerY - radius * 0.36 + currentY * 7)
  ctx.rotate(-0.55)
  ctx.beginPath()
  ctx.ellipse(0, 0, radius * 0.32, radius * 0.13, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(235, 248, 255, 0.26)'
  ctx.shadowColor = 'rgba(117, 180, 255, 0.34)'
  ctx.shadowBlur = 12
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.translate(centerX - radius * 0.20, centerY - radius * 0.48)
  ctx.rotate(-0.55)
  const glint = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.14)
  glint.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
  glint.addColorStop(0.22, 'rgba(230, 249, 255, 0.78)')
  glint.addColorStop(1, 'rgba(200, 224, 255, 0)')
  ctx.fillStyle = glint
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 4. Front half of orbital ring
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.rotate(-0.46 + currentX * 0.08)
  ctx.scale(1, 0.28)
  ctx.beginPath()
  ctx.arc(0, 0, radius * 1.45, 0, Math.PI)
  ctx.lineWidth = 2.1
  ctx.strokeStyle = 'rgba(242, 250, 255, 0.86)'
  ctx.shadowColor = 'rgba(165, 212, 255, 0.68)'
  ctx.shadowBlur = 8
  ctx.stroke()
  ctx.restore()

  ctx.restore()

  animationFrameId = requestAnimationFrame(render2D)
}

onMounted(() => {
  initEngine()

  if (typeof window !== 'undefined') {
    window.addEventListener('pointermove', handleGlobalPointerMove, { passive: true })
    window.addEventListener('pointerout', handleGlobalPointerOut)
    window.addEventListener('blur', handleWindowBlur)
  }

  // Accessibility: Listen to prefers-reduced-motion
  if (typeof window !== 'undefined' && window.matchMedia) {
    mediaQueryList = window.matchMedia('(prefers-reduced-motion: reduce)')
    engine?.setReducedMotion(mediaQueryList.matches)

    motionChangeHandler = (event: MediaQueryListEvent) => {
      engine?.setReducedMotion(event.matches)
    }
    mediaQueryList.addEventListener('change', motionChangeHandler)
  }

  // Performance: Pause rendering when leaving viewport
  if (typeof IntersectionObserver !== 'undefined' && containerRef.value) {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            resume()
          } else {
            pause()
          }
        }
      },
      { threshold: 0.05 },
    )
    intersectionObserver.observe(containerRef.value)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('pointermove', handleGlobalPointerMove)
    window.removeEventListener('pointerout', handleGlobalPointerOut)
    window.removeEventListener('blur', handleWindowBlur)
  }
  if (mediaQueryList && motionChangeHandler) {
    mediaQueryList.removeEventListener('change', motionChangeHandler)
    mediaQueryList = null
    motionChangeHandler = null
  }
  if (intersectionObserver) {
    intersectionObserver.disconnect()
    intersectionObserver = null
  }
  if (engine) {
    engine.dispose()
    engine = null
  }
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
})
</script>

<template>
  <div
    class="glass-bubble-wrapper relative h-full w-full pointer-events-none select-none overflow-visible"
    aria-hidden="true"
  >
    <!-- WebGL / Engine Canvas Container keeps a transparent horizontal bleed so the bubble is not box-clipped -->
    <div
      ref="containerRef"
      class="glass-bubble-canvas absolute inset-0 h-full w-full pointer-events-none"
    />

    <!-- 2D fallback uses the same bleed as the WebGL canvas -->
    <canvas
      v-if="use2dFallback"
      ref="canvas2dRef"
      class="block h-full w-full pointer-events-none absolute inset-0"
    />

    <!-- Elegant cursive slogan overlay (Knowledge Connects Everything) nicely distanced from left title -->
    <div
      v-if="props.showTypography"
      class="bubble-decorative-typography absolute pointer-events-none select-none z-10"
      :style="sloganStyle"
    >
      <div class="relative">
        <span class="slogan-text">
          Knowledge
          <br>
          <span class="slogan-sub">Connects</span>
          <br>
          <span class="slogan-end">Everything</span>
        </span>

        <!-- Distinct Four-pointed Sparkle (✦) -->
        <span
          class="sparkle-star"
          aria-hidden="true"
        >✦</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.glass-bubble-wrapper {
  --bubble-canvas-bleed: 180px;
  contain: layout style;
  overflow: visible;
}

/* The renderer needs a little breathing room beyond the visual slot. The
 * element stays absolutely positioned, so this cannot change page layout. */
.glass-bubble-canvas,
.glass-bubble-wrapper > canvas {
  top: 0 !important;
  left: calc(0px - var(--bubble-canvas-bleed)) !important;
  width: calc(100% + var(--bubble-canvas-bleed) + var(--bubble-canvas-bleed)) !important;
  /* Smooth radial fade prevents any hard cutoff line when glow or particle
   * effects reach the canvas boundary. The solid centre is wide enough to
   * keep the bubble body and orbital ring fully opaque. */
  -webkit-mask-image: radial-gradient(ellipse 85% 90% at 50% 50%, black 40%, transparent 100%);
  mask-image: radial-gradient(ellipse 85% 90% at 50% 50%, black 40%, transparent 100%);
}

.glass-bubble-canvas :deep(canvas) {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  width: 100% !important;
  height: 100% !important;
  display: block !important;
}

.bubble-decorative-typography {
  top: 27%;
  right: calc(26% + var(--bubble-slogan-shift-x));
  user-select: none;
  pointer-events: none;
  transform-origin: center;
}

.slogan-text {
  display: inline-block;
  font-family: 'Caveat', 'Dancing Script', 'Brush Script MT', 'Bradley Hand', 'Segoe Script', cursive, serif;
  font-size: calc(19px * var(--bubble-slogan-scale));
  font-weight: 500;
  line-height: 1.05;
  letter-spacing: 0.02em;
  color: #818cf8;
  text-shadow: 0 4px 14px rgba(129, 140, 248, 0.25);
  transform: rotate(-16deg);
}

.slogan-sub {
  margin-left: 0.8em;
}

.slogan-end {
  margin-left: 1.4em;
}

.sparkle-star {
  position: absolute;
  bottom: 2px;
  left: 6px;
  font-size: calc(15px * var(--bubble-slogan-scale));
  color: #818cf8;
  text-shadow: 0 0 12px rgba(129, 140, 248, 0.9);
  animation: pulse-twinkle 2.5s ease-in-out infinite alternate;
}

@keyframes pulse-twinkle {
  0% {
    transform: scale(0.85);
    opacity: 0.65;
  }
  100% {
    transform: scale(1.2);
    opacity: 1;
  }
}
</style>
