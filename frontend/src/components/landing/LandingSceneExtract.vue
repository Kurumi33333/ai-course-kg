<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { gsap } from 'gsap'
import { sfx } from '@/lib/sound'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import Counter from '@/components/vuebits/Counter.vue'
import LandingScene from './LandingScene.vue'
import { DEMO_CANDIDATES, SOURCE_SEGMENT, formatConfidence } from './landingDemo'

gsap.registerPlugin(DrawSVGPlugin)

/*
 * 场景二「AI 只负责挑候选」：讲义原句里的证据依次被高亮扫过，
 * 每扫过一句，对应的候选就从原文里飞出来，带着画出来的置信度圆环。
 * 静态（reduced-motion / 未播放）即最终状态。
 */
const text = SOURCE_SEGMENT.text

/* 把原文切成「普通 / 证据」片段，证据按出现顺序编号，用于逐句扫亮。 */
const evidences = [...new Set(DEMO_CANDIDATES.map(c => c.evidence))]
  .map(evidence => ({ evidence, start: text.indexOf(evidence) }))
  .filter(item => item.start >= 0)
  .sort((a, b) => a.start - b.start)

const parts: Array<{ text: string, mark: boolean }> = []
let cursor = 0
for (const { evidence, start } of evidences) {
  if (start < cursor) continue
  if (start > cursor) parts.push({ text: text.slice(cursor, start), mark: false })
  parts.push({ text: evidence, mark: true })
  cursor = start + evidence.length
}
if (cursor < text.length) parts.push({ text: text.slice(cursor), mark: false })

const chips = [...DEMO_CANDIDATES].sort((a, b) => text.indexOf(a.evidence) - text.indexOf(b.evidence))

const nodes = ref(31)
const relations = ref(47)
const root = ref<InstanceType<typeof LandingScene> | null>(null)
let ctx: gsap.Context | null = null

function play(from = -1) {
  ctx?.revert()
  nodes.value = 0
  relations.value = 0
  const el = root.value?.$el as HTMLElement | undefined
  if (!el) return null
  ctx = gsap.context(() => {
    const tl = gsap.timeline({ delay: 0.25 })
    tl.from('.landing-x-text', { opacity: 0, y: 24, duration: 0.8, ease: 'power3.out' })
      .fromTo('.landing-x-mark', { '--landing-x-sweep': 0 }, { '--landing-x-sweep': 1, duration: 0.55, stagger: 0.32, ease: 'power2.inOut' }, 0.4)
    el.querySelectorAll('.landing-x-mark').forEach((_, index) => tl.call(sfx.highlight, [], 0.4 + index * 0.32))
    if (from === 0) {
      // 从首屏来：标题下那排短语正飞过来落位（页面在转场里做），这里只在它们到达时接住。
      tl.from('.landing-x-chip', { autoAlpha: 0, duration: 0.3, ease: 'none' }, 0.25)
    } else {
      tl.from('.landing-x-chip', {
        x: -120, y: 30, rotation: -6, scale: 0.8, opacity: 0, duration: 0.8, stagger: 0.18, ease: 'back.out(1.7)',
      }, 0.7)
      el.querySelectorAll('.landing-x-chip').forEach((_, index) => tl.call(sfx.place, [index], 0.7 + index * 0.18 + 0.3))
    }
    // 圆环画到各自的置信度，而不是画满。
    el.querySelectorAll<SVGElement>('.landing-x-ring-value').forEach((ring, index) => {
      tl.fromTo(ring, { drawSVG: '0%' }, { drawSVG: `${ring.dataset.value ?? 0}%`, duration: 1, ease: 'power2.out' }, 0.9 + index * 0.18)
        .call(sfx.draw, [], 0.9 + index * 0.18)
    })
    tl.call(() => {
        nodes.value = 31
        relations.value = 47
      }, [], 1.3)
  }, el)
  return ctx
}

function reset() {
  ctx?.revert()
  ctx = null
  nodes.value = 31
  relations.value = 47
}

onBeforeUnmount(() => ctx?.revert())
defineExpose({ play, reset })
</script>

<template>
  <LandingScene
    ref="root"
    tone="paper"
    label="AI 抽取候选"
  >
    <div class="landing-shell landing-x">
      <header class="landing-scene-head">
        <h2
          class="landing-heading"
          data-scene-heading
        >
          AI 只负责挑出候选
        </h2>
        <p
          class="landing-lead"
          data-scene-lead
        >
          它读每一段讲义，把可能的知识点挑出来，每条都必须带着原文里的证据句。找不到证据，就不输出。
        </p>
      </header>

      <div class="landing-x-stage">
        <p class="landing-x-text">
          <template
            v-for="(item, index) in parts"
            :key="index"
          >
            <span
              v-if="item.mark"
              class="landing-x-mark"
            >{{ item.text }}</span><span v-else>{{ item.text }}</span>
          </template>
        </p>

        <ul
          class="landing-x-chips"
          aria-label="候选知识点"
        >
          <li
            v-for="chip in chips"
            :key="chip.key"
            class="landing-x-chip"
            :data-key="chip.key"
            :data-low="chip.confidence < 0.6 || undefined"
          >
            <svg
              class="landing-x-ring"
              viewBox="0 0 36 36"
              aria-hidden="true"
            >
              <circle
                class="landing-x-ring-track"
                cx="18"
                cy="18"
                r="15"
              />
              <circle
                class="landing-x-ring-value"
                cx="18"
                cy="18"
                r="15"
                pathLength="100"
                :data-value="Math.round(chip.confidence * 100)"
                :style="{ strokeDasharray: `${Math.round(chip.confidence * 100)} 100` }"
              />
            </svg>
            <span class="landing-x-chip-name">{{ chip.name }}</span>
            <span class="landing-x-chip-meta">{{ chip.type }} · {{ formatConfidence(chip.confidence) }}</span>
          </li>
        </ul>
      </div>

      <div class="landing-x-counts">
        <div>
          <Counter
            :value="nodes"
            :font-size="64"
            :places="[10, 1]"
            :gap="2"
            :horizontal-padding="0"
            :gradient-height="0"
            font-weight="600"
          />
          <p>个知识点候选</p>
        </div>
        <div>
          <Counter
            :value="relations"
            :font-size="64"
            :places="[10, 1]"
            :gap="2"
            :horizontal-padding="0"
            :gradient-height="0"
            font-weight="600"
          />
          <p>条关系候选</p>
        </div>
        <p class="landing-x-note">
          全部进入待审核，一条也不会自己写进图谱
        </p>
      </div>
    </div>
  </LandingScene>
</template>
