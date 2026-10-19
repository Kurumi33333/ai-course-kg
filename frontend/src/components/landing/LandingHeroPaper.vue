<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { sfx } from '@/lib/sound'
import PaperCrumple from '@/components/vuebits/PaperCrumple.vue'
import { DEMO_CANDIDATES, SOURCE_SEGMENT, type DemoNodeKey } from './landingDemo'

/*
 * 首屏的讲义纸：由乱到序。
 *   1. 以揉皱状态落进画面（资料还很乱）；
 *   2. 自己抹平；
 *   3. 证据句被逐句高亮；
 *   4. 每句证据化成一个候选短语，飞到标题下方（短语元素由页面传入）。
 * 访客仍可以按住揉它，松手即复原；揉的时候高亮层暂时隐去。
 *
 * 纹理是干净的讲义（WebGL 贴图，颜色只能写字面值，与 tokens 人工同步）；
 * 高亮是叠在纸面上的 DOM 层，按纹理里的逐字坐标定位，所以能单独做扫光，
 * 也能拿到每句证据在屏幕上的位置，作为短语的起飞点。
 */
const PAPER = '#f6f2ea'
const INK = '#202938'
const MUTED = '#6b7686'

const WIDTH = 640
const HEIGHT = 860
const PADDING = 56
const LINE = 56
const FONT = 30
const TOP = PADDING + 160
const CHARS_PER_LINE = Math.floor((WIDTH - PADDING * 2) / FONT)
const PUNCTUATION = new Set('，。、；：！？')
/* 纹理按 2 倍分辨率栅格化：纸面放大后小字仍然清楚。坐标仍按 WIDTH×HEIGHT 计算。 */
const TEXTURE_SCALE = 2

/* 纸面尺寸（CSS 像素）。场景高度按视口高度取，矮屏上自动收小。 */
const PAPER_WIDTH = 380
const PAPER_HEIGHT = Math.round(PAPER_WIDTH * (860 / 640))

interface Glyph { char: string, x: number, y: number }

function escapeXml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/* 逐字排版；行首不放标点，标点悬挂到上一行行尾。返回每个字在纹理里的基线坐标。 */
function layout(text: string): Glyph[] {
  const result: Glyph[] = []
  let line = 0
  let col = 0
  for (const char of text) {
    if (col >= CHARS_PER_LINE && !PUNCTUATION.has(char)) {
      line += 1
      col = 0
    }
    result.push({ char, x: PADDING + col * FONT, y: TOP + line * LINE })
    col += 1
  }
  return result
}

const glyphs = layout(SOURCE_SEGMENT.text)

function buildTexture() {
  const body = glyphs.map(g => `<text x="${g.x}" y="${g.y}">${escapeXml(g.char)}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * TEXTURE_SCALE}" height="${HEIGHT * TEXTURE_SCALE}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<rect width="100%" height="100%" fill="${PAPER}"/>
<g font-family="Noto Sans SC, Microsoft YaHei, PingFang SC, sans-serif" fill="${MUTED}" font-size="20">
<text x="${PADDING}" y="${PADDING + 10}">${escapeXml(SOURCE_SEGMENT.course)} · ${escapeXml(SOURCE_SEGMENT.location)}</text>
</g>
<g font-family="Noto Serif SC, Songti SC, SimSun, serif" fill="${INK}" font-weight="600" font-size="40">
<text x="${PADDING}" y="${PADDING + 84}">3.1 什么是机器学习</text>
</g>
<g font-family="Noto Serif SC, Songti SC, SimSun, serif" fill="${INK}" font-size="${FONT}">${body}</g>
<g font-family="Noto Sans SC, Microsoft YaHei, PingFang SC, sans-serif" fill="${MUTED}" font-size="18">
<text x="${PADDING}" y="${HEIGHT - PADDING}">— 12 —</text>
</g>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/*
 * 每条证据句拆成按行的高亮段（百分比坐标，相对纸面）。
 * 只取会进入图谱的候选（置信度 ≥ 0.6），顺序按在原文中出现的先后。
 */
const evidences = [...new Set(DEMO_CANDIDATES.filter(c => c.confidence >= 0.6).map(c => c.evidence))]
  .sort((a, b) => SOURCE_SEGMENT.text.indexOf(a) - SOURCE_SEGMENT.text.indexOf(b))

const marks = evidences.flatMap((evidence, order) => {
  const start = SOURCE_SEGMENT.text.indexOf(evidence)
  const runs = new Map<number, { x0: number, x1: number }>()
  for (let i = start; i < start + evidence.length; i += 1) {
    const glyph = glyphs[i]!
    const run = runs.get(glyph.y) ?? { x0: glyph.x, x1: glyph.x + FONT }
    run.x0 = Math.min(run.x0, glyph.x)
    run.x1 = Math.max(run.x1, glyph.x + FONT)
    runs.set(glyph.y, run)
  }
  return [...runs].map(([y, run]) => ({
    order,
    style: {
      left: `${(run.x0 / WIDTH) * 100}%`,
      top: `${((y - FONT + 2) / HEIGHT) * 100}%`,
      width: `${((run.x1 - run.x0) / WIDTH) * 100}%`,
      height: `${((FONT + 10) / HEIGHT) * 100}%`,
    },
  }))
})

/* 候选 key → 它的证据句序号，供短语找到自己的起飞点。 */
function evidenceOrder(key: DemoNodeKey) {
  const candidate = DEMO_CANDIDATES.find(c => c.key === key)
  return candidate ? evidences.indexOf(candidate.evidence) : -1
}

const textureSrc = buildTexture()
const paperRef = ref<InstanceType<typeof PaperCrumple> | null>(null)
const figureRef = ref<HTMLElement | null>(null)
const handling = ref(false)
const sceneHeight = ref(560)
/* 场景高度：桌面按视口高度的 2/3（上限 600），窄栏（手机堆叠布局）再按栏宽收小，避免首屏溢出。 */
function measureScene() {
  const columnWidth = figureRef.value?.clientWidth ?? 500
  sceneHeight.value = Math.round(Math.min(600, Math.max(320, window.innerHeight * 0.66), columnWidth * 1.05))
}

let ready = false
let readyResolvers: Array<() => void> = []
const whenReady = () => ready ? Promise.resolve() : new Promise<void>(resolve => readyResolvers.push(resolve))

function onReady() {
  window.requestAnimationFrame(alignOverlay)
  ready = true
  readyResolvers.forEach(resolve => resolve())
  readyResolvers = []
}

function onPaperState(state: string) {
  handling.value = state === 'holding'
}

const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms))

const ROTATION_DEG = -4
const overlayStyle = ref<Record<string, string>>({})

/*
 * 把高亮层对齐到纸面真实的投影位置：向 PaperCrumple 要平整纸面三个角在屏幕上的坐标，
 * 用一个仿射 matrix() 把 100×100 的高亮层映射上去，层内按百分比定位的高亮就和纹理逐字对齐。
 */
function alignOverlay() {
  const corners = paperRef.value?.corners()
  if (!corners) return
  const [topLeft, topRight, bottomLeft] = corners
  const matrix = [
    (topRight.x - topLeft.x) / 100,
    (topRight.y - topLeft.y) / 100,
    (bottomLeft.x - topLeft.x) / 100,
    (bottomLeft.y - topLeft.y) / 100,
    topLeft.x,
    topLeft.y,
  ]
  overlayStyle.value = { transform: `matrix(${matrix.join(', ')})` }
}

let ctx: gsap.Context | null = null
let playToken = 0

/*
 * 播放首屏序列。chips 是标题下方的候选短语（带 data-key），
 * 它们从对应证据句的位置起飞，落到自己在标题下的位置。
 */
function play(chips: HTMLElement[]) {
  const token = ++playToken
  ctx?.revert()
  const figure = figureRef.value
  if (!figure) return null
  paperRef.value?.crumple(0.92, true)

  // 纸面已就绪（回到首屏时）：第一段停顿用 context 里的 delayedCall，
  // 这样场景引擎在转场中暂停入场动画时，这段停顿也一起暂停，节奏与首次播放一致。
  let firstPause: Promise<void> | null = null
  ctx = gsap.context(() => {
    gsap.set('.landing-paper-mark', { scaleX: 0 })
    gsap.set(chips, { autoAlpha: 0 })
    gsap.from(figure, { y: -260, rotation: 26, opacity: 0, duration: 1.6, ease: 'elastic.out(1, 0.6)', delay: 0.2 })
    gsap.delayedCall(0.5, () => sfx.page(1))
    if (ready) firstPause = new Promise<void>(resolve => { gsap.delayedCall(1, resolve) })
  }, figure)

  void continuePlay(token, figure, chips, firstPause)
  return ctx
}

async function continuePlay(token: number, figure: HTMLElement, chips: HTMLElement[], firstPause: Promise<void> | null) {
  await whenReady()
  await (firstPause ?? wait(1000))
  if (token !== playToken) return
  paperRef.value?.smooth(1.4)
  sfx.page(1)
  await wait(1500)
  if (token !== playToken || !ctx) return

  alignOverlay()
  ctx.add(() => {
    const tl = gsap.timeline()
    figure.querySelectorAll<HTMLElement>('.landing-paper-mark').forEach((mark) => {
      const order = Number(mark.dataset.order)
      tl.to(mark, { scaleX: 1, duration: 0.42, ease: 'power2.inOut' }, order * 0.32)
        .call(sfx.highlight, [], order * 0.32)
    })
    chips.forEach((chip) => {
      const order = evidenceOrder(chip.dataset.key as DemoNodeKey)
      const mark = figure.querySelector<HTMLElement>(`.landing-paper-mark[data-order="${order}"]`)
      if (!mark) return
      const from = mark.getBoundingClientRect()
      const to = chip.getBoundingClientRect()
      tl.fromTo(chip,
        {
          autoAlpha: 0,
          x: from.left + from.width / 2 - (to.left + to.width / 2),
          y: from.top + from.height / 2 - (to.top + to.height / 2),
          scale: 0.5,
          rotation: -10,
        },
        { autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: 0, duration: 1.1, ease: 'power3.inOut' },
        0.3 + order * 0.32)
      tl.call(sfx.slip, [], 0.3 + order * 0.32)
    })
  })
}

function reset() {
  playToken += 1
  ctx?.revert()
  ctx = null
  paperRef.value?.smooth(0.06)
}

const onResize = () => {
  measureScene()
  window.requestAnimationFrame(alignOverlay)
}
onMounted(() => {
  measureScene()
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  playToken += 1
  ctx?.revert()
})
defineExpose({ play, reset })
</script>

<template>
  <figure
    ref="figureRef"
    class="landing-hero-paper"
  >
    <PaperCrumple
      ref="paperRef"
      :src="textureSrc"
      :alt="`${SOURCE_SEGMENT.course}讲义第 12 页：${SOURCE_SEGMENT.text}`"
      :width="PAPER_WIDTH"
      :height="PAPER_HEIGHT"
      :scene-height="sceneHeight"
      image-fit="contain"
      release-behavior="restore"
      paper-color="#f6f2ea"
      :crumple-amount="0.9"
      :fold-count="8"
      :wrinkle-depth="0.75"
      :crease-strength="0"
      :light-intensity="2"
      :light-angle="-30"
      :shadow="true"
      :shadow-opacity="0.35"
      :drag-rotation="14"
      :rotation="ROTATION_DEG"
      :detail="64"
      @ready="onReady"
      @state-change="onPaperState"
    >
      <div
        class="landing-paper-overlay"
        :style="overlayStyle"
        :data-hidden="handling || undefined"
        aria-hidden="true"
      >
        <span
          v-for="(mark, index) in marks"
          :key="index"
          class="landing-paper-mark"
          :data-order="mark.order"
          :style="mark.style"
        />
      </div>
    </PaperCrumple>
    <figcaption class="landing-hero-paper-caption">
      讲义里的证据句被一句句找出来，变成候选知识点。按住纸面，可以把它揉一揉。
    </figcaption>
  </figure>
</template>
