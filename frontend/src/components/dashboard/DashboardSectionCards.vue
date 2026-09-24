<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useId } from 'vue'
import { useRouter } from 'vue-router'
import {
  IconChevronRight,
  IconFileText,
  IconSearch,
  IconShare,
} from '@tabler/icons-vue'
import type { Course, DashboardMetricItem, DashboardNextAction } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'

const props = withDefaults(defineProps<{
  items?: DashboardMetricItem[]
  extractionStatus?: string
  nextAction?: DashboardNextAction
  course?: Course | null
}>(), {
  items: () => [],
  extractionStatus: '',
  nextAction: () => ({
    kind: 'link',
    label: '上传课程资源',
    description: '',
    href: '/courses',
    tone: 'primary',
  }),
  course: null,
})

const emit = defineEmits<{
  openTask: []
}>()

const router = useRouter()
const { scope: paintStage, hoverCard } = useDashboardMotion()
const paintFilterPrefix = useId()
const paintDriftScale = 0.5

function paintFilterId(stepId: number, dropIndex: number) {
  return `${paintFilterPrefix}-paint-${stepId}-${dropIndex}`
}

type WaveTerm = { a: number; w: number; p: number }

// Scaled from 颜料滴 2D 效果.html; the phases differ for each step so they do
// not move in lockstep.
const paintDrops: {
  size: number
  base: { x: number; y: number }
  px: WaveTerm[]
  py: WaveTerm[]
}[] = [
  {
    size: 58, base: { x: -4, y: -2 },
    px: [{ a: 2.75, w: 0.21, p: 0.3 }, { a: 1.5, w: 0.50, p: 2.1 }],
    py: [{ a: 2.25, w: 0.27, p: 1.4 }, { a: 1.25, w: 0.58, p: 0.6 }],
  },
  {
    size: 50, base: { x: 3, y: -1 },
    px: [{ a: 2.5, w: 0.24, p: 1.9 }, { a: 1.25, w: 0.55, p: 0.2 }],
    py: [{ a: 2.75, w: 0.19, p: 0.5 }, { a: 1.5, w: 0.62, p: 2.4 }],
  },
  {
    size: 46, base: { x: 0, y: 4 },
    px: [{ a: 2.25, w: 0.29, p: 0.8 }, { a: 1.5, w: 0.47, p: 1.6 }],
    py: [{ a: 2.5, w: 0.22, p: 2.0 }, { a: 1.25, w: 0.60, p: 0.1 }],
  },
]

function wave(terms: WaveTerm[], t: number) {
  return terms.reduce((sum, term) => sum + term.a * Math.sin(t * term.w + term.p), 0)
}

let paintFrameId = 0
let paintMotionQuery: MediaQueryList | null = null
let onPaintMotionChange: (() => void) | null = null

onMounted(() => {
  const layers = paintStage.value?.querySelectorAll<HTMLElement>('.stepper-step__paint-drop')
  const displacementOffsets = paintStage.value?.querySelectorAll<SVGElement>('.stepper-step__paint-displacement-offset')
  if (!layers?.length) return

  const paints = Array.from(layers, (element, index) => {
    const drop = paintDrops[index % paintDrops.length]!
    element.style.width = `${drop.size}px`
    element.style.height = `${drop.size}px`
    element.style.left = '50%'
    element.style.top = '48%'
    return {
      element,
      drop,
      displacementOffset: displacementOffsets?.[index],
      phase: Math.random() * Math.PI * 2,
      speed: 3.6 + Math.random() * 0.4,
    }
  })

  paintMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

  function frame(now: number) {
    const time = now / 1000
    paints.forEach(({ element, drop, displacementOffset, phase, speed }) => {
      const t = time * speed + phase
      const x = (drop.base.x + wave(drop.px, t)) * paintDriftScale
      const y = (drop.base.y + wave(drop.py, t)) * paintDriftScale
      element.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`
      displacementOffset?.setAttribute('dx', `${Math.sin(time * 0.1 * speed + phase) * 1.2}`)
      displacementOffset?.setAttribute('dy', `${Math.cos(time * 0.085 * speed + phase) * 1.2}`)
    })
    if (!paintMotionQuery?.matches) paintFrameId = requestAnimationFrame(frame)
  }

  onPaintMotionChange = () => {
    cancelAnimationFrame(paintFrameId)
    frame(paintMotionQuery?.matches ? 0 : performance.now())
  }
  paintMotionQuery.addEventListener('change', onPaintMotionChange)
  frame(paintMotionQuery.matches ? 0 : performance.now())
})

onBeforeUnmount(() => {
  cancelAnimationFrame(paintFrameId)
  if (onPaintMotionChange) paintMotionQuery?.removeEventListener('change', onPaintMotionChange)
})

const activeStepId = computed(() => {
  const resourceCount = Number(props.items[0]?.value || 0)
  const nodeCount = Number(props.items[1]?.value || 0)
  const pendingCount = Number(props.items[3]?.value || 0)
  const nextActionLabel = props.nextAction?.label || ''

  if (resourceCount === 0 || nextActionLabel.includes('资源')) return 1
  if (nodeCount === 0 || props.nextAction?.kind === 'task' || nextActionLabel.includes('抽取')) return 2
  if (pendingCount > 0 || nextActionLabel.includes('审核')) return 3
  return 3
})

const steps = computed(() => [
  {
    id: 1,
    title: '上传课程资源',
    line1: '支持 PDF / DOCX / TXT',
    line2: '自动识别内容',
    icon: IconFileText,
    tone: 'blue',
    route: props.course ? `/courses/${props.course.id}/resources` : '/courses',
  },
  {
    id: 2,
    title: '抽取实体与关系',
    line1: '自动识别知识点、概念',
    line2: '及其关系',
    icon: IconShare,
    tone: 'purple',
    route: props.course ? `/courses/${props.course.id}/extraction` : '/courses',
  },
  {
    id: 3,
    title: '审核并优化',
    line1: '人工审核抽取结果',
    line2: '确保准确性',
    icon: IconSearch,
    tone: 'orange',
    route: props.course ? `/courses/${props.course.id}/review` : '/courses',
  },
].map((step) => ({
  ...step,
  state: step.id < activeStepId.value ? 'complete' : step.id === activeStepId.value ? 'active' : 'upcoming',
})))

function handleStepClick(step: (typeof steps.value)[0]) {
  if (step.id === 2 && props.nextAction?.kind === 'task') {
    emit('openTask')
  } else {
    void router.push(step.route)
  }
}

</script>

<template>
  <section
    ref="paintStage"
    class="dashboard-home-build relative z-10 mt-4 w-full"
    aria-labelledby="dashboard-home-build-title"
  >
    <svg
      class="stepper-step__filter-defs"
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <template
          v-for="step in steps"
          :key="step.id"
        >
          <filter
            v-for="dropIndex in paintDrops.length"
            :id="paintFilterId(step.id, dropIndex - 1)"
            :key="`${step.id}-${dropIndex}`"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.025 0.032"
              numOctaves="1"
              :seed="step.id * 3 + dropIndex"
              result="oilNoise"
            />
            <feOffset
              class="stepper-step__paint-displacement-offset"
              in="oilNoise"
              dx="0"
              dy="0"
              result="movingOilNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="movingOilNoise"
              scale="3.2"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </template>
      </defs>
    </svg>

    <!-- Section Title: 从课程资料开始，构建知识图谱 -->
    <h2
      id="dashboard-home-build-title"
      class="text-base sm:text-lg font-bold text-slate-900 tracking-tight"
    >
      从课程资料开始，构建知识图谱
    </h2>

    <!-- 3-step strip: only the current action owns a surface; the other steps stay open. -->
    <div class="dashboard-home-build-steps-grid grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2 sm:gap-2 w-full mt-3">
      <template
        v-for="(step, index) in steps"
        :key="step.id"
      >
        <AppMaterialCard
          role="button"
          tabindex="0"
          :aria-current="step.state === 'active' ? 'step' : undefined"
          :data-state="step.state"
          class="stepper-step group relative flex items-center gap-3 p-3 cursor-pointer select-none"
          :class="`stepper-step--${step.state}`"
          content-class="flex items-center gap-3 min-w-0"
          @click="handleStepClick(step)"
          @pointerenter="hoverCard($event, true)"
          @pointerleave="hoverCard($event, false)"
          @keydown.enter="handleStepClick(step)"
          @keydown.space.prevent="handleStepClick(step)"
        >
          <!-- Icon -->
          <div
            class="stepper-step__icon rounded-full size-9 shrink-0 flex items-center justify-center relative"
            :data-tone="step.tone"
          >
            <span
              class="stepper-step__paint"
              aria-hidden="true"
            >
              <span
                class="stepper-step__paint-drop rounded-full stepper-step__paint-drop--one"
                :style="{ filter: `url(#${paintFilterId(step.id, 0)})` }"
              />
              <span
                class="stepper-step__paint-drop rounded-full stepper-step__paint-drop--two"
                :style="{ filter: `url(#${paintFilterId(step.id, 1)})` }"
              />
              <span
                class="stepper-step__paint-drop rounded-full stepper-step__paint-drop--three"
                :style="{ filter: `url(#${paintFilterId(step.id, 2)})` }"
              />
            </span>
            <component
              :is="step.icon"
              class="stepper-step__glyph size-4 stroke-[1.8]"
            />
          </div>

          <!-- Text Content -->
          <div class="flex flex-col min-w-0 pr-2">
            <span class="text-[13px] font-bold text-slate-800 dark:text-slate-100 tracking-tight truncate">
              {{ step.title }}
            </span>
            <span class="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {{ step.line1 }} · {{ step.line2 }}
            </span>
          </div>
        </AppMaterialCard>

        <!-- Flow Connector Arrow -->
        <div
          v-if="index < steps.length - 1"
          class="connector-arrow hidden sm:flex items-center justify-center px-0.5 shrink-0 select-none text-slate-300 dark:text-slate-600"
          aria-hidden="true"
        >
          <IconChevronRight class="size-4 stroke-[2]" />
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.stepper-step {
  outline: none;
}
.stepper-step__icon {
  color: var(--stepper-paint-ink);
  background: transparent;
  border-radius: 50%;
  box-shadow: none;
}
.stepper-step__filter-defs {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}
.stepper-step__paint {
  position: absolute;
  inset: 0;
  overflow: visible;
  isolation: isolate;
  pointer-events: none;
}
.stepper-step__paint-drop {
  position: absolute;
  display: block;
  background: radial-gradient(
    circle at 50% 50%,
    rgb(var(--stepper-paint-color) / 0.92) 0%,
    rgb(var(--stepper-paint-color) / 0.72) 48%,
    rgb(var(--stepper-paint-color) / 0.28) 80%,
    rgb(var(--stepper-paint-color) / 0) 100%
  );
  border-radius: 50%;
  mix-blend-mode: var(--dashboard-home-step-paint-blend-mode);
  will-change: transform;
}
.stepper-step__paint-drop--one {
  --stepper-paint-color: var(--stepper-paint-one);
}
.stepper-step__paint-drop--two {
  --stepper-paint-color: var(--stepper-paint-two);
}
.stepper-step__paint-drop--three {
  --stepper-paint-color: var(--stepper-paint-three);
}
.stepper-step__glyph {
  position: relative;
  z-index: 1;
  color: var(--stepper-paint-ink);
}
.stepper-step__icon {
  --stepper-paint-ink: var(--dashboard-home-step-paint-ink);
}
.stepper-step__icon[data-tone='blue'] {
  --stepper-paint-one: var(--dashboard-home-step-paint-blue-one);
  --stepper-paint-two: var(--dashboard-home-step-paint-blue-two);
  --stepper-paint-three: var(--dashboard-home-step-paint-blue-three);
  --stepper-paint-ink: var(--dashboard-home-step-paint-ink);
}
.stepper-step__icon[data-tone='purple'] {
  --stepper-paint-one: var(--dashboard-home-step-paint-purple-one);
  --stepper-paint-two: var(--dashboard-home-step-paint-purple-two);
  --stepper-paint-three: var(--dashboard-home-step-paint-purple-three);
  --stepper-paint-ink: var(--dashboard-home-step-paint-ink);
}
.stepper-step__icon[data-tone='orange'] {
  --stepper-paint-one: var(--dashboard-home-step-paint-orange-one);
  --stepper-paint-two: var(--dashboard-home-step-paint-orange-two);
  --stepper-paint-three: var(--dashboard-home-step-paint-orange-three);
  --stepper-paint-ink: var(--dashboard-home-step-paint-ink);
}
.stepper-step--active .stepper-step__icon {
  box-shadow: none;
}
.stepper-step:focus-visible {
  outline: 2px solid rgb(var(--dashboard-home-brand-purple-rgb) / 50%);
  outline-offset: 3px;
  box-shadow: none;
}

@media (prefers-reduced-motion: reduce) {
  .stepper-step__paint-drop {
    will-change: auto;
  }
}
</style>
