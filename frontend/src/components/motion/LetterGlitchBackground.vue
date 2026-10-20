<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { readCssColor, useAmbientCanvas, useThemeClassChange } from '@/composables/useAmbientCanvas'

/*
 * Letter Glitch（vue-bits 背景）：一整屏字符网格，每个字符随机换字、换色并平滑过渡。
 * 画布只在可见且允许动效时逐帧运行；减弱动效或不可见时停在静态一帧。
 * 颜色取自墨场 Token，主题切换时重新读取。
 */
const props = withDefaults(defineProps<{
  /** 候选颜色；为空时取墨场 Token。 */
  glitchColors?: string[]
  /** 每隔多少毫秒换一批字符。 */
  glitchSpeed?: number
  smooth?: boolean
  outerVignette?: boolean
  centerVignette?: boolean
  characters?: string
  fontSize?: number
}>(), {
  glitchColors: () => [],
  glitchSpeed: 50,
  smooth: true,
  outerVignette: true,
  centerVignette: false,
  characters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$&*()-_+=/[]{};:<>.,0123456789',
  fontSize: 16,
})

interface Cell {
  char: string
  color: [number, number, number]
  target: [number, number, number]
  progress: number
}

const containerRef = useTemplateRef<HTMLDivElement>('containerRef')
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvasRef')

const CHAR_WIDTH = 10
const CHAR_HEIGHT = 20
const TOKEN_FALLBACKS: Array<[string, string]> = [
  ['--kg-ink-accent', '#9fb8d4'],
  ['--kg-ink-muted', '#9aa8b8'],
  ['--kg-ink-line', '#2c3a4a'],
]

let cells: Cell[] = []
let columns = 0
let rows = 0
let palette: Array<[number, number, number]> = []
let lastGlitch = 0
let resizeObserver: ResizeObserver | undefined

function parseColor(color: string): [number, number, number] {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color.trim())?.[1]
  if (hex) {
    const full = hex.length === 3 ? [...hex].map(value => value + value).join('') : hex
    return [0, 2, 4].map(index => Number.parseInt(full.slice(index, index + 2), 16)) as [number, number, number]
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(color.trim())?.[1]
  const values = rgb?.split(/[\s,/]+/).filter(Boolean).slice(0, 3).map(Number)
  return values?.length === 3 ? values as [number, number, number] : [159, 184, 212]
}

function readPalette() {
  const source = props.glitchColors.length
    ? props.glitchColors
    : TOKEN_FALLBACKS.map(([token, fallback]) => (
      containerRef.value ? readCssColor(containerRef.value, token, fallback) : fallback
    ))
  palette = source.map(parseColor)
}

const randomChar = () => props.characters[Math.floor(Math.random() * props.characters.length)] ?? ' '
const randomColor = () => palette[Math.floor(Math.random() * palette.length)] ?? [159, 184, 212]

function mix(from: number, to: number, progress: number) {
  return Math.round(from + (to - from) * progress)
}

function draw() {
  const canvas = canvasRef.value
  const context = canvas?.getContext('2d')
  if (!canvas || !context || !cells.length) return
  const ratio = window.devicePixelRatio || 1
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  context.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio)
  context.font = `${props.fontSize}px "Noto Sans SC", sans-serif`
  context.textBaseline = 'top'
  cells.forEach((cell, index) => {
    const x = (index % columns) * CHAR_WIDTH
    const y = Math.floor(index / columns) * CHAR_HEIGHT
    context.fillStyle = `rgb(${cell.color[0]} ${cell.color[1]} ${cell.color[2]})`
    context.fillText(cell.char, x, y)
  })
}

function buildGrid() {
  const container = containerRef.value
  const canvas = canvasRef.value
  if (!container || !canvas) return
  const { width, height } = container.getBoundingClientRect()
  if (!width || !height) return
  const ratio = window.devicePixelRatio || 1
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  columns = Math.ceil(width / CHAR_WIDTH)
  rows = Math.ceil(height / CHAR_HEIGHT)
  readPalette()
  cells = Array.from({ length: columns * rows }, () => {
    const color = randomColor()
    return { char: randomChar(), color, target: color, progress: 1 }
  })
  draw()
}

function renderFrame(timestamp: number) {
  if (!cells.length) return
  if (timestamp - lastGlitch >= props.glitchSpeed) {
    const batch = Math.max(1, Math.floor(cells.length * 0.05))
    for (let i = 0; i < batch; i += 1) {
      const cell = cells[Math.floor(Math.random() * cells.length)]
      if (!cell) continue
      cell.char = randomChar()
      cell.target = randomColor()
      if (props.smooth) cell.progress = 0
      else cell.color = cell.target
    }
    lastGlitch = timestamp
  }
  if (props.smooth) {
    for (const cell of cells) {
      if (cell.progress >= 1) continue
      cell.progress = Math.min(1, cell.progress + 0.05)
      cell.color = [
        mix(cell.color[0], cell.target[0], cell.progress),
        mix(cell.color[1], cell.target[1], cell.progress),
        mix(cell.color[2], cell.target[2], cell.progress),
      ]
    }
  }
  draw()
}

useAmbientCanvas(containerRef, renderFrame, true, 30)
useThemeClassChange(() => {
  readPalette()
  draw()
})

onMounted(() => {
  buildGrid()
  if (typeof ResizeObserver !== 'undefined' && containerRef.value) {
    let timer = 0
    resizeObserver = new ResizeObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(buildGrid, 120)
    })
    resizeObserver.observe(containerRef.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<template>
  <div
    ref="containerRef"
    class="letter-glitch"
    aria-hidden="true"
  >
    <canvas
      ref="canvasRef"
      class="letter-glitch-canvas"
    />
    <span
      v-if="props.outerVignette"
      class="letter-glitch-vignette letter-glitch-vignette--outer"
    />
    <span
      v-if="props.centerVignette"
      class="letter-glitch-vignette letter-glitch-vignette--center"
    />
  </div>
</template>

<style scoped>
.letter-glitch {
  position: relative;
  overflow: hidden;
  pointer-events: none;
}

.letter-glitch-canvas {
  display: block;
}

.letter-glitch-vignette {
  position: absolute;
  inset: 0;
}

.letter-glitch-vignette--outer {
  background: radial-gradient(circle, transparent 55%, var(--kg-ink-field) 100%);
}

.letter-glitch-vignette--center {
  background: radial-gradient(circle, var(--kg-ink-field) 0%, transparent 60%);
}
</style>
