<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import AppBrandMark from '@/components/primitives/AppBrandMark.vue'
import LandingHeroPaper from '@/components/landing/LandingHeroPaper.vue'
import LandingScene from '@/components/landing/LandingScene.vue'
import LandingSceneExtract from '@/components/landing/LandingSceneExtract.vue'
import LandingSceneGate from '@/components/landing/LandingSceneGate.vue'
import LandingSceneGraph from '@/components/landing/LandingSceneGraph.vue'
import LandingScenePath from '@/components/landing/LandingScenePath.vue'
import LandingShaderField from '@/components/landing/LandingShaderField.vue'
import LandingTicket from '@/components/landing/LandingTicket.vue'
import { DEMO_CANDIDATES, SOURCE_SEGMENT } from '@/components/landing/landingDemo'
import RotatingText from '@/components/motion/RotatingText.vue'
import SplitTextReveal from '@/components/motion/SplitText.vue'
import { Button } from '@/components/ui/button'
import LandingSoundToggle from '@/components/landing/LandingSoundToggle.vue'
import ThemeToggle from '@/components/theme/ThemeToggle.vue'
import { useLandingScenes, type LandingSceneHandle } from '@/composables/useLandingScenes'
import { useReducedMotion } from '@/design/useReducedMotion'
import { routePaths } from '@/lib/routes'
import { sfx } from '@/lib/sound'
import { PRODUCT_BRAND } from '@/lib/brand'

gsap.registerPlugin(SplitText)

/*
 * 知序：让知识有序。六个满屏场景，一屏一件事：
 *   首屏（讲义还很乱）→ AI 挑候选 → 老师放行 → 图谱与出处 → 学习路径 → 开始。
 * 场景切换、吸附与转场见 useLandingScenes；每个场景自己的动画在 play()/reset() 里。
 */
const SCENES = [
  { label: '首页', tone: 'ink' },
  { label: 'AI 候选', tone: 'paper' },
  { label: '人工审核', tone: 'ink' },
  { label: '图谱溯源', tone: 'paper' },
  { label: '学习路径', tone: 'ink' },
  { label: '开始使用', tone: 'ink' },
] as const

const navLinks = [
  { scene: 1, label: '工作流程' },
  { scene: 2, label: '审核' },
  { scene: 4, label: '学习路径' },
] as const

const heroWords = ['有迹可循', '连成图谱', '按序可学', '找得到出处'] as const
const reducedMotion = useReducedMotion()
const rotatingTransition = { duration: 0.5, ease: [0.16, 1, 0.3, 1] } as const

/* 首屏标题下的候选短语：从讲义纸上的证据句飞来，翻到下一屏时再飞进候选列表。 */
const heroChips = DEMO_CANDIDATES
  .filter(c => c.confidence >= 0.6)
  .sort((a, b) => SOURCE_SEGMENT.text.indexOf(a.evidence) - SOURCE_SEGMENT.text.indexOf(b.evidence))

const rootRef = ref<HTMLElement | null>(null)
const heroPaperRef = ref<InstanceType<typeof LandingHeroPaper> | null>(null)
const heroChipsRef = ref<HTMLElement | null>(null)
const chipLayerRef = ref<HTMLElement | null>(null)
const heroRef = ref<InstanceType<typeof LandingScene> | null>(null)
const closeRef = ref<InstanceType<typeof LandingScene> | null>(null)
const ticketRef = ref<InstanceType<typeof LandingTicket> | null>(null)
const extractRef = ref<LandingSceneHandle | null>(null)
const gateRef = ref<LandingSceneHandle | null>(null)
const graphRef = ref<LandingSceneHandle | null>(null)
const pathRef = ref<LandingSceneHandle | null>(null)

/* 首屏与收尾的动画写在这里；其余场景各自实现 play()/reset()。 */
let heroCtx: gsap.Context | null = null
let closeCtx: gsap.Context | null = null
let closeSplit: SplitText | null = null

const heroHandle: LandingSceneHandle = {
  play() {
    heroCtx?.revert()
    const el = heroRef.value?.$el as HTMLElement | undefined
    if (!el) return
    heroCtx = gsap.context(() => {
      gsap.from('.landing-hero-lead, .landing-hero-actions > *', { y: 28, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: 0.7 })
    }, el)
    const chips = Array.from(heroChipsRef.value?.querySelectorAll<HTMLElement>('.landing-hero-chip') ?? [])
    gsap.delayedCall(0.35, () => sfx.typeRun(5, 85))
    return [heroCtx, heroPaperRef.value?.play(chips)]
  },
  reset() {
    heroCtx?.revert()
    heroCtx = null
    heroPaperRef.value?.reset()
  },
}

const closeHandle: LandingSceneHandle = {
  play() {
    closeCtx?.revert()
    const el = closeRef.value?.$el as HTMLElement | undefined
    const name = el?.querySelector('.landing-footer-name')
    if (!el || !name) return
    closeSplit ??= SplitText.create(name, { type: 'chars', mask: 'chars' })
    const chars = closeSplit.chars
    closeCtx = gsap.context(() => {
      gsap.from(chars, { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.5 })
      gsap.from('.landing-close-actions > *', { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, delay: 0.6 })
      // 入场券从右下方甩进来，落定时带一点回弹。
      gsap.from('.landing-close-ticket', { x: 120, y: 60, rotation: 14, opacity: 0, duration: 1.2, ease: 'back.out(1.4)', delay: 0.8 })
      gsap.delayedCall(1.4, () => sfx.stamp())
      gsap.delayedCall(0.6, () => sfx.typeRun(Math.max(4, chars.length), 120))
      // 票落定后，票根开始周期性地「扯两下」提示可以撕。
      ticketRef.value?.startHint()
    }, el)
    return closeCtx
  },
  reset() {
    closeCtx?.revert()
    closeCtx = null
  },
}

const sceneHandles = computed<Array<LandingSceneHandle | null>>(() => [
  heroHandle,
  extractRef.value,
  gateRef.value,
  graphRef.value,
  pathRef.value,
  closeHandle,
])

/*
 * 首屏 → 第二屏的衔接：标题下的短语复制到顶层，随转场一起飞到第二屏候选列表里对应的位置，
 * 到位后淡出，由第二屏自己的候选接住（它的 play(0) 只做淡入）。
 * 第二屏此刻是隐藏但已布局好的，直接量它的最终位置即可。
 */
function carryChipsIntoExtract(timeline: gsap.core.Timeline) {
  const layer = chipLayerRef.value
  const root = rootRef.value
  if (!layer || !root) return
  const chips = Array.from(heroChipsRef.value?.querySelectorAll<HTMLElement>('.landing-hero-chip') ?? [])
  chips.forEach((chip, index) => {
    const target = root.querySelector<HTMLElement>(`.landing-x-chip[data-key="${chip.dataset.key}"]`)
    if (!target) return
    const from = chip.getBoundingClientRect()
    const to = target.getBoundingClientRect()
    const clone = chip.cloneNode(true) as HTMLElement
    clone.classList.add('landing-hero-chip--flying')
    Object.assign(clone.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` })
    layer.appendChild(clone)
    gsap.set(chip, { autoAlpha: 0 })
    timeline
      .to(clone, {
        x: to.left - from.left,
        y: to.top - from.top,
        width: to.width,
        height: to.height,
        duration: 1.05,
        ease: 'power3.inOut',
      }, 0.05 + index * 0.04)
      .to(clone, { autoAlpha: 0, duration: 0.25, ease: 'none', onComplete: () => clone.remove() }, 1.05 + index * 0.04)
  })
}

const { current, enabled, goTo } = useLandingScenes({
  root: rootRef,
  count: SCENES.length,
  scenes: sceneHandles,
  onTransition: (from, to, timeline) => {
    if (from === 0 && to === 1) carryChipsIntoExtract(timeline)
  },
})

/* WebGL 只在当前场景及相邻场景挂载：叠放的隐藏场景不应该继续占 GPU。 */
function live(index: number) {
  return !enabled.value || Math.abs(current.value - index) <= 1
}

/* 导航、圆点、按钮的点按与悬停声音，统一在根节点代理。 */
const SOUND_PRESS = '.landing-nav-link, .landing-brand, .landing-dot, .landing-nav-login, .landing-nav-cta, .landing-sound, .landing-g-replay, .landing-close-actions a, .landing-close-actions button'
const SOUND_HOVER = '.landing-nav-link, .landing-brand, .landing-dot'
let lastHover: Element | null = null
function onPress(event: PointerEvent) {
  if ((event.target as Element | null)?.closest?.(SOUND_PRESS)) sfx.click()
}
function onHover(event: PointerEvent) {
  const hot = (event.target as Element | null)?.closest?.(SOUND_HOVER) ?? null
  if (hot && hot !== lastHover) sfx.hover()
  lastHover = hot
}

const navOnInk = computed(() => enabled.value && SCENES[current.value]?.tone === 'ink')

onBeforeUnmount(() => {
  heroCtx?.revert()
  closeCtx?.revert()
  closeSplit?.revert()
})
</script>

<template>
  <div
    ref="rootRef"
    class="landing-page"
    :data-current="enabled ? current : undefined"
    :class="{ 'landing-page--scenes': enabled, 'landing-page--reduced': reducedMotion }"
    @pointerdown="onPress"
    @pointerover="onHover"
  >
    <header
      class="landing-nav"
      :data-on-ink="navOnInk || undefined"
    >
      <div class="landing-nav-inner">
        <a
          class="landing-brand"
          href="#"
          @click.prevent="goTo(0)"
        >
          <AppBrandMark class="landing-brand-mark" />
          <span>{{ PRODUCT_BRAND.name }}</span>
        </a>

        <nav
          class="landing-nav-links"
          aria-label="页面导航"
        >
          <a
            v-for="link in navLinks"
            :key="link.label"
            class="landing-nav-link"
            href="#"
            :aria-current="current === link.scene ? 'true' : undefined"
            @click.prevent="goTo(link.scene)"
          >
            {{ link.label }}
          </a>
        </nav>

        <div class="landing-nav-actions">
          <LandingSoundToggle class="landing-nav-theme" />
          <ThemeToggle class="landing-nav-theme" />
          <Button
            as-child
            variant="ghost"
            size="lg"
            class="landing-nav-login"
          >
            <RouterLink :to="routePaths.login">
              登录
            </RouterLink>
          </Button>
          <Button
            as-child
            size="lg"
            class="landing-nav-cta"
          >
            <RouterLink :to="routePaths.register">
              开始创建
            </RouterLink>
          </Button>
        </div>
      </div>
    </header>

    <nav
      v-if="enabled"
      class="landing-dots"
      aria-label="场景"
      :data-on-ink="navOnInk || undefined"
    >
      <button
        v-for="(scene, index) in SCENES"
        :key="scene.label"
        type="button"
        class="landing-dot"
        :aria-label="scene.label"
        :aria-current="current === index ? 'true' : undefined"
        @click="goTo(index)"
      >
        <span class="landing-dot-label">{{ scene.label }}</span>
      </button>
    </nav>

    <!-- 跨场景飞行的短语副本放在这一层，压在所有场景之上。 -->
    <div
      ref="chipLayerRef"
      class="landing-chip-layer"
      aria-hidden="true"
    />

    <main class="landing-scenes">
      <LandingScene
        ref="heroRef"
        data-scene="0"
        tone="ink"
        label="知序首页"
      >
        <template #backdrop>
          <LandingShaderField
            v-if="live(0)"
            variant="fibers"
          />
        </template>
        <div class="landing-shell landing-hero-grid">
          <div class="landing-hero-copy">
            <h1 class="landing-hero-title">
              <SplitTextReveal
                text="让课程知识"
                tag="span"
                split-type="chars"
                class-name="landing-hero-line"
                text-align="left"
                :delay="45"
                :duration="0.9"
                ease="power3.out"
                :from="{ opacity: 0, y: 48, rotateX: -60 }"
                :to="{ opacity: 1, y: 0, rotateX: 0 }"
                :threshold="0"
                root-margin="0px"
              />
              <span class="landing-hero-line landing-hero-line--accent">
                <RotatingText
                  :texts="heroWords"
                  main-class-name="landing-hero-rotator"
                  split-level-class-name="landing-hero-rotator-clip"
                  :initial="reducedMotion ? { y: 0, opacity: 1 } : { y: '110%', opacity: 0 }"
                  :animate="{ y: 0, opacity: 1 }"
                  :exit="reducedMotion ? { y: 0, opacity: 1 } : { y: '-110%', opacity: 0 }"
                  :transition="rotatingTransition"
                  :rotation-interval="2800"
                  :stagger-duration="0.03"
                  :auto="!reducedMotion"
                  animate-presence-mode="wait"
                />
              </span>
            </h1>
            <ul
              ref="heroChipsRef"
              class="landing-hero-chips"
              aria-label="从讲义里找出的候选知识点"
            >
              <li
                v-for="chip in heroChips"
                :key="chip.key"
                class="landing-hero-chip"
                :data-key="chip.key"
              >
                {{ chip.name }}
              </li>
            </ul>
            <p class="landing-hero-lead">
              上传讲义，AI 从原文里抽出候选知识点和关系。老师核对出处、逐条确认后，它们才会写入课程图谱。
            </p>
            <div class="landing-hero-actions">
              <Button
                as-child
                size="xl"
                class="landing-ink-cta"
              >
                <RouterLink :to="routePaths.register">
                  开始创建课程
                </RouterLink>
              </Button>
              <RouterLink
                class="landing-text-link landing-text-link--ink"
                :to="routePaths.login"
              >
                已有账号，登录
              </RouterLink>
            </div>
          </div>

          <div data-landing-no-swipe>
            <LandingHeroPaper ref="heroPaperRef" />
          </div>
        </div>

        <button
          v-if="enabled"
          type="button"
          class="landing-hero-next"
          aria-label="下一屏"
          @click="goTo(1)"
        >
          <span class="landing-hero-next-label">向下</span>
          <span class="landing-hero-next-line" />
        </button>
      </LandingScene>

      <LandingSceneExtract
        ref="extractRef"
        data-scene="1"
      />
      <LandingSceneGate
        ref="gateRef"
        data-scene="2"
      />
      <LandingSceneGraph
        ref="graphRef"
        data-scene="3"
      />
      <LandingScenePath
        ref="pathRef"
        data-scene="4"
        :live="live(4)"
      />

      <LandingScene
        ref="closeRef"
        data-scene="5"
        tone="ink"
        label="开始使用"
      >
        <template #backdrop>
          <LandingShaderField
            v-if="live(5)"
            variant="waves"
          />
        </template>
        <div class="landing-shell landing-close">
          <h2
            class="landing-close-title"
            data-scene-heading
          >
            把这学期的讲义，整理成一张查得到出处的图
          </h2>
          <div class="landing-close-actions">
            <Button
              as-child
              size="xl"
              class="landing-ink-cta"
            >
              <RouterLink :to="routePaths.register">
                开始创建课程
              </RouterLink>
            </Button>
            <RouterLink
              class="landing-text-link landing-text-link--ink"
              :to="routePaths.login"
            >
              已有账号，登录
            </RouterLink>
          </div>

          <footer class="landing-footer">
            <div class="landing-footer-stage">
              <p class="landing-footer-name">
                {{ PRODUCT_BRAND.name }}
              </p>
              <div
                class="landing-close-ticket"
                data-landing-no-swipe
              >
                <LandingTicket ref="ticketRef" />
              </div>
            </div>
            <div class="landing-footer-row">
              <p class="landing-footer-note">
                {{ PRODUCT_BRAND.workspace }}。AI 抽取的内容一律先进候选，经人工审核后才写入图谱。
              </p>
              <nav
                class="landing-footer-links"
                aria-label="页脚导航"
              >
                <RouterLink :to="routePaths.login">
                  登录
                </RouterLink>
                <RouterLink :to="routePaths.register">
                  注册
                </RouterLink>
                <RouterLink :to="routePaths.courses">
                  课程管理
                </RouterLink>
              </nav>
            </div>
          </footer>
        </div>
      </LandingScene>
    </main>
  </div>
</template>

<style src="../styles/domains/landing-page.css"></style>
