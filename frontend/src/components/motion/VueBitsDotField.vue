<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useReducedMotion } from '@/design/useReducedMotion'

interface Dot {
  anchorX: number
  anchorY: number
  x: number
  y: number
}

const props = withDefaults(defineProps<{
  dotRadius?: number
  dotSpacing?: number
  cursorRadius?: number
  bulgeStrength?: number
}>(), {
  dotRadius: 1.15,
  dotSpacing: 21,
  cursorRadius: 260,
  bulgeStrength: 30,
})

const reducedMotion = useReducedMotion()
const rootRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
let root: HTMLDivElement | null = null
let canvas: HTMLCanvasElement | null = null
let context: CanvasRenderingContext2D | null = null
let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let themeObserver: MutationObserver | null = null
let animationFrameId: number | null = null
let visible = true
let documentVisible = true
let width = 0
let height = 0
let dots: Dot[] = []
let highlightColor: [number, number, number] = [0, 0, 0]
let primaryColor: [number, number, number] = [0, 0, 0]
let pointer = { x: -9999, y: -9999, active: false }

function parseColor(value: string): [number, number, number] {
  const color = value.trim()
  const hexDigits = color.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1]
  if (hexDigits) {
    const digits = hexDigits.length === 3
      ? hexDigits.split('').map((part) => part + part).join('')
      : hexDigits
    return [
      Number.parseInt(digits.slice(0, 2), 16),
      Number.parseInt(digits.slice(2, 4), 16),
      Number.parseInt(digits.slice(4, 6), 16),
    ]
  }

  const rgb = color.match(/[\d.]+/g)
  if (rgb && rgb.length >= 3) {
    return [Number(rgb[0]), Number(rgb[1]), Number(rgb[2])]
  }
  return [0, 0, 0]
}

function readThemeColors() {
  if (!root) return
  const style = getComputedStyle(root)
  highlightColor = parseColor(style.getPropertyValue('--kg-brand-highlight'))
  primaryColor = parseColor(style.getPropertyValue('--primary'))
}

function buildDots() {
  const step = props.dotRadius + props.dotSpacing
  const columns = Math.floor(width / step)
  const rows = Math.floor(height / step)
  const padX = (width % step) / 2
  const padY = (height % step) / 2
  const nextDots: Dot[] = new Array(rows * columns)
  let index = 0

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = padX + column * step + step / 2
      const y = padY + row * step + step / 2
      nextDots[index] = { anchorX: x, anchorY: y, x, y }
      index += 1
    }
  }
  dots = nextDots
}

function rgba(color: [number, number, number], alpha: number) {
  return 'rgba(' + color[0] + ', ' + color[1] + ', ' + color[2] + ', ' + alpha + ')'
}

function drawFrame() {
  if (!context || !width || !height) {
    animationFrameId = null
    return
  }

  context.clearRect(0, 0, width, height)
  const gradient = context.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, rgba(highlightColor, 0.34))
  gradient.addColorStop(1, rgba(primaryColor, 0.3))
  context.fillStyle = gradient
  context.beginPath()

  let moving = false
  const radiusSquared = props.cursorRadius * props.cursorRadius
  const shouldMove = pointer.active && !reducedMotion.value

  for (let index = 0; index < dots.length; index += 1) {
    const dot = dots[index]
    if (!dot) continue
    let targetX = dot.anchorX
    let targetY = dot.anchorY

    if (shouldMove) {
      const dx = dot.anchorX - pointer.x
      const dy = dot.anchorY - pointer.y
      const distanceSquared = dx * dx + dy * dy
      if (distanceSquared < radiusSquared && distanceSquared > 0) {
        const distance = Math.sqrt(distanceSquared)
        const falloff = 1 - distance / props.cursorRadius
        const push = falloff * falloff * props.bulgeStrength
        targetX += (dx / distance) * push
        targetY += (dy / distance) * push
      }
    }

    dot.x += (targetX - dot.x) * 0.18
    dot.y += (targetY - dot.y) * 0.18
    if (Math.abs(targetX - dot.x) > 0.08 || Math.abs(targetY - dot.y) > 0.08) moving = true
    context.moveTo(dot.x + props.dotRadius, dot.y)
    context.arc(dot.x, dot.y, props.dotRadius, 0, Math.PI * 2)
  }

  context.fill()
  if (moving && visible && documentVisible && !reducedMotion.value) {
    animationFrameId = requestAnimationFrame(drawFrame)
  } else {
    animationFrameId = null
  }
}

function stopAnimation() {
  if (animationFrameId === null) return
  cancelAnimationFrame(animationFrameId)
  animationFrameId = null
}

function scheduleDraw() {
  if (!visible || !documentVisible || reducedMotion.value) {
    stopAnimation()
    drawFrame()
    return
  }
  if (animationFrameId === null) animationFrameId = requestAnimationFrame(drawFrame)
}

function resizeCanvas() {
  if (!root || !canvas || !context) return
  const bounds = root.getBoundingClientRect()
  width = bounds.width
  height = bounds.height
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * pixelRatio)
  canvas.height = Math.round(height * pixelRatio)
  canvas.style.width = width + 'px'
  canvas.style.height = height + 'px'
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  readThemeColors()
  buildDots()
  drawFrame()
}

function setPointer(clientX: number, clientY: number) {
  if (!root || reducedMotion.value) return
  const bounds = root.getBoundingClientRect()
  pointer.x = clientX - bounds.left
  pointer.y = clientY - bounds.top
  pointer.active = true
  scheduleDraw()
}

function clearPointer() {
  if (!pointer.active) return
  pointer.active = false
  scheduleDraw()
}

function handleVisibilityChange() {
  documentVisible = !document.hidden
  if (documentVisible) scheduleDraw()
  else stopAnimation()
}

defineExpose({ setPointer, clearPointer })

watch(reducedMotion, (isReduced) => {
  if (isReduced) {
    pointer.active = false
    stopAnimation()
    for (let index = 0; index < dots.length; index += 1) {
      const dot = dots[index]
      if (!dot) continue
      dot.x = dot.anchorX
      dot.y = dot.anchorY
    }
    drawFrame()
  }
})

onMounted(() => {
  root = rootRef.value
  canvas = canvasRef.value
  context = canvas?.getContext('2d', { alpha: true }) ?? null
  if (!root || !canvas || !context) return

  resizeObserver = new ResizeObserver(resizeCanvas)
  resizeObserver.observe(root)

  if (typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(([entry]) => {
      if (!entry) return
      visible = entry.isIntersecting
      if (visible) scheduleDraw()
      else stopAnimation()
    })
    intersectionObserver.observe(root)
  }

  themeObserver = new MutationObserver(() => {
    readThemeColors()
    drawFrame()
  })
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })
  document.addEventListener('visibilitychange', handleVisibilityChange)
  resizeCanvas()
})

onBeforeUnmount(() => {
  stopAnimation()
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  themeObserver?.disconnect()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  root = null
  canvas = null
  context = null
  dots = []
})
</script>

<template>
  <div
    ref="rootRef"
    class="landing-dot-field-root"
    aria-hidden="true"
  >
    <canvas ref="canvasRef" />
  </div>
</template>
