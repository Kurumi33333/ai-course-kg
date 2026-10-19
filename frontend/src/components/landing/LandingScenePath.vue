<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { gsap } from 'gsap'
import { sfx } from '@/lib/sound'
import TrueFocus from '@/components/vuebits/TrueFocus.vue'
import LandingScene from './LandingScene.vue'
import LandingShaderField from './LandingShaderField.vue'
import { LEARNING_PATH } from './landingDemo'

/*
 * 场景五「前置关系排出先学什么」：路线随时间画出，焦点框逐站移动，
 * 下方给出这一站排在这里的原文理由。可以点站名直接跳。
 * 静态时停在终点（神经网络），路线画满。
 */
defineProps<{ live?: boolean }>()

const sentence = LEARNING_PATH.map(s => s.name).join('|')
const step = ref(LEARNING_PATH.length - 1)
const root = ref<InstanceType<typeof LandingScene> | null>(null)
let ctx: gsap.Context | null = null

function play() {
  ctx?.revert()
  step.value = 0
  const el = root.value?.$el as HTMLElement | undefined
  if (!el) return null
  ctx = gsap.context(() => {
    const progress = { value: 0 }
    gsap.timeline({ delay: 0.5 })
      .fromTo('.landing-p-track-line', { scaleX: 0 }, { scaleX: 1, duration: 5, ease: 'none' }, 0)
      .to(progress, {
        value: 1,
        duration: 5,
        ease: 'none',
        onUpdate: () => {
          const next = Math.min(LEARNING_PATH.length - 1, Math.floor(progress.value * LEARNING_PATH.length))
          // 焦点每走到下一站，落一粒逐级升高的小钟。
          if (next !== step.value) sfx.place(next)
          step.value = next
        },
      }, 0)
  }, el)
  return ctx
}

function choose(index: number) {
  ctx?.revert()
  ctx = null
  if (index !== step.value) sfx.place(index)
  step.value = index
}

function reset() {
  ctx?.revert()
  ctx = null
  step.value = LEARNING_PATH.length - 1
}

onBeforeUnmount(() => ctx?.revert())
defineExpose({ play, reset })
</script>

<template>
  <LandingScene
    ref="root"
    tone="ink"
    label="学习路径"
  >
    <template #backdrop>
      <LandingShaderField
        v-if="live !== false"
        variant="threads"
      />
    </template>

    <div class="landing-shell landing-p">
      <header class="landing-scene-head">
        <h2
          class="landing-heading"
          data-scene-heading
        >
          前置关系，排出先学什么
        </h2>
      </header>

      <div
        class="landing-p-focus"
        aria-hidden="true"
      >
        <TrueFocus
          :sentence="sentence"
          separator="|"
          :active-index="step"
          :blur-amount="5"
          border-color="var(--landing-ink-accent)"
          glow-color="transparent"
          :animation-duration="0.45"
          word-class="landing-p-word"
        />
      </div>

      <div
        class="landing-p-route"
        data-landing-no-swipe
      >
        <div
          class="landing-p-track"
          aria-hidden="true"
        >
          <span class="landing-p-track-line" />
        </div>
        <ol class="landing-p-stations">
          <li
            v-for="(station, index) in LEARNING_PATH"
            :key="station.name"
          >
            <button
              type="button"
              class="landing-p-station"
              :data-active="index === step || undefined"
              :data-reached="index <= step || undefined"
              @click="choose(index)"
            >
              <span class="landing-p-place">{{ station.place }}</span>
              <span class="landing-p-name">{{ station.name }}</span>
            </button>
          </li>
        </ol>
      </div>

      <p
        class="landing-p-reason"
        aria-live="polite"
      >
        <span class="landing-p-reason-label">为什么排在这里</span>
        {{ LEARNING_PATH[step]?.reason }}
      </p>
    </div>
  </LandingScene>
</template>
