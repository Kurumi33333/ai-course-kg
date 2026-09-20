<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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

// Dynamic Staggered Typography Transform State
const sloganTransform = ref({
  tx: 0,
  ty: 0,
  rot: -16,
  l1x: 0,
  l1y: 0,
  l2x: 0,
  l2y: 0,
  l3x: 0,
  l3y: 0,
  sx: 0,
  sy: 0,
})

const sloganStyle = computed(() => ({
  '--bubble-slogan-shift-x': `${dashboardHomeDesign.heroBubbleSloganShift}px`,
  '--bubble-slogan-scale': `${dashboardHomeDesign.heroBubbleSloganScale}`,
  '--slogan-tx': `${sloganTransform.value.tx.toFixed(2)}px`,
  '--slogan-ty': `${sloganTransform.value.ty.toFixed(2)}px`,
  '--slogan-rot': `${sloganTransform.value.rot.toFixed(2)}deg`,
  '--line1-tx': `${sloganTransform.value.l1x.toFixed(2)}px`,
  '--line1-ty': `${sloganTransform.value.l1y.toFixed(2)}px`,
  '--line2-tx': `${sloganTransform.value.l2x.toFixed(2)}px`,
  '--line2-ty': `${sloganTransform.value.l2y.toFixed(2)}px`,
  '--line3-tx': `${sloganTransform.value.l3x.toFixed(2)}px`,
  '--line3-ty': `${sloganTransform.value.l3y.toFixed(2)}px`,
  '--sparkle-tx': `${sloganTransform.value.sx.toFixed(2)}px`,
  '--sparkle-ty': `${sloganTransform.value.sy.toFixed(2)}px`,
}))

let engine: BubbleEngine | null = null
let animationFrameId: number | null = null
let typographyRafId: number | null = null
let lastTypographyTime = 0
let sloganX = 0
let sloganY = 0
let sloganVelX = 0
let sloganVelY = 0
let sloganElapsed = 0
let isReducedMotion = false
let isPausedState = false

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

function updateTypographyPhysics(dt: number): void {
  if (isReducedMotion) {
    sloganTransform.value = {
      tx: 0,
      ty: 0,
      rot: -16,
      l1x: 0,
      l1y: 0,
      l2x: 0,
      l2y: 0,
      l3x: 0,
      l3y: 0,
      sx: 0,
      sy: 0,
    }
    return
  }

  sloganElapsed += dt

  // 1. Fetch live physical pull from bubble engine (or fallback to pointer NDC)
  const pullX = engine ? engine.pullOffset.x : targetX * 0.35
  const pullY = engine ? engine.pullOffset.y : -targetY * 0.35

  // 2. Targeted physical displacement (~46px responsive travel matching the bubble)
  const targetPxX = pullX * 46.0
  const targetPxY = -pullY * 42.0

  // 3. Smooth spring-damper tracking with gentle fluid feel
  const springStiffness = 30.0
  const springDamping = 7.2
  const fx = (targetPxX - sloganX) * springStiffness - sloganVelX * springDamping
  const fy = (targetPxY - sloganY) * springStiffness - sloganVelY * springDamping
  sloganVelX += fx * dt
  sloganVelY += fy * dt
  sloganX += sloganVelX * dt
  sloganY += sloganVelY * dt

  // 4. Ambient idle breathing drift
  const driftX = Math.sin(sloganElapsed * 0.42) * 4.5 + Math.sin(sloganElapsed * 0.20 + 0.8) * 1.8
  const driftY = Math.cos(sloganElapsed * 0.34) * 4.0 + Math.sin(sloganElapsed * 0.16 + 0.5) * 1.5

  // 5. Dynamic organic tilt
  const dynamicRot = -16.0 + sloganX * 0.16 - sloganY * 0.10

  // 6. Asynchronous staggered line parallax ("不要太统一" — layered fluid drag)
  // Line 1: Knowledge (Anchor layer)
  const l1x = driftX * 0.85
  const l1y = driftY * 0.85

  // Line 2: Connects (Slightly larger amplitude with inertia lag)
  const l2x = driftX * 1.08 + Math.sin(sloganElapsed * 0.55 + 0.5) * 2.8 - sloganVelX * 0.04
  const l2y = driftY * 1.08 + Math.cos(sloganElapsed * 0.48 + 0.5) * 2.4 - sloganVelY * 0.04

  // Line 3: Everything (Greatest elasticity and trailing motion)
  const l3x = driftX * 1.28 + Math.sin(sloganElapsed * 0.65 + 1.1) * 4.2 - sloganVelX * 0.08
  const l3y = driftY * 1.28 + Math.cos(sloganElapsed * 0.58 + 1.1) * 3.6 - sloganVelY * 0.08

  // Sparkle ✦ (Lively floating shimmer)
  const sx = Math.sin(sloganElapsed * 1.3) * 4.0 - sloganVelX * 0.10
  const sy = Math.cos(sloganElapsed * 1.1) * 3.5 - sloganVelY * 0.10

  sloganTransform.value = {
    tx: sloganX + driftX,
    ty: sloganY + driftY,
    rot: dynamicRot,
    l1x,
    l1y,
    l2x,
    l2y,
    l3x,
    l3y,
    sx,
    sy,
  }
}

function startTypographyLoop(): void {
  if (typographyRafId !== null) return
  lastTypographyTime = typeof performance !== 'undefined' ? performance.now() : Date.now()

  const loop = (now: number) => {
    if (isPausedState) {
      typographyRafId = null
      return
    }
    const dt = Math.min((now - lastTypographyTime) / 1000, 0.05)
    lastTypographyTime = now
    updateTypographyPhysics(dt)
    typographyRafId = requestAnimationFrame(loop)
  }

  typographyRafId = requestAnimationFrame(loop)
}

function stopTypographyLoop(): void {
  if (typographyRafId !== null) {
    cancelAnimationFrame(typographyRafId)
    typographyRafId = null
  }
}

function pause(): void {
  isPausedState = true
  stopTypographyLoop()
  engine?.pause()
}

function resume(): void {
  isPausedState = false
  startTypographyLoop()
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
    isReducedMotion = mediaQueryList.matches
    engine?.setReducedMotion(isReducedMotion)

    motionChangeHandler = (event: MediaQueryListEvent) => {
      isReducedMotion = event.matches
      engine?.setReducedMotion(event.matches)
    }
    mediaQueryList.addEventListener('change', motionChangeHandler)
  }

  // Start continuous fluid typography motion
  startTypographyLoop()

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
  stopTypographyLoop()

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
          <span class="slogan-line slogan-line-1">Knowledge</span>
          <br>
          <span class="slogan-line slogan-line-2 slogan-sub">Connects</span>
          <br>
          <span class="slogan-line slogan-line-3 slogan-end">Everything</span>
        </span>

        <!-- Distinct Four-pointed Sparkle (✦) -->
        <span class="sparkle-wrapper">
          <span
            class="sparkle-star"
            aria-hidden="true"
          >✦</span>
        </span>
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
  transform: translate3d(var(--slogan-tx, 0px), var(--slogan-ty, 0px), 0) rotate(var(--slogan-rot, -16deg));
  will-change: transform;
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
}

.slogan-line {
  display: inline-block;
  will-change: transform;
}

.slogan-line-1 {
  transform: translate3d(var(--line1-tx, 0px), var(--line1-ty, 0px), 0);
}

.slogan-line-2 {
  transform: translate3d(var(--line2-tx, 0px), var(--line2-ty, 0px), 0);
}

.slogan-line-3 {
  transform: translate3d(var(--line3-tx, 0px), var(--line3-ty, 0px), 0);
}

.slogan-sub {
  margin-left: 0.8em;
}

.slogan-end {
  margin-left: 1.4em;
}

.sparkle-wrapper {
  position: absolute;
  bottom: 2px;
  left: 6px;
  transform: translate3d(var(--sparkle-tx, 0px), var(--sparkle-ty, 0px), 0);
  will-change: transform;
}

.sparkle-star {
  display: block;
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

@media (prefers-reduced-motion: reduce) {
  .bubble-decorative-typography {
    transform: rotate(-16deg) !important;
  }
  .slogan-line,
  .sparkle-wrapper {
    transform: none !important;
  }
  .sparkle-star {
    animation: none !important;
  }
}
</style>
