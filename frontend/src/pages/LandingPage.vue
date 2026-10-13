<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { AnimatePresence, LayoutGroup, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion-v'
import { RouterLink } from 'vue-router'
import AppBrandMark from '@/components/primitives/AppBrandMark.vue'
import LandingKnowledgeExtraction from '@/components/landing/LandingKnowledgeExtraction.vue'
import FolderFloat from '@/components/motion/FolderFloat.vue'
import RotatingText from '@/components/motion/RotatingText.vue'
import SplitText from '@/components/motion/SplitText.vue'
import { Button } from '@/components/ui/button'
import ThemeToggle from '@/components/theme/ThemeToggle.vue'
import VueBitsDotField from '@/components/motion/VueBitsDotField.vue'
import { motionTokens } from '@/design/motion'
import { useReducedMotion } from '@/design/useReducedMotion'
import { routePaths } from '@/lib/routes'
import { PRODUCT_BRAND } from '@/lib/brand'

const heroTitlePrefix = '让课程知识'
const heroTitleLead = '变得'
const heroRotatingTexts = ['清晰', '可追溯', '有迹可循', '更容易理解']
const heroTitleTransition = { type: 'spring', damping: 30, stiffness: 400 } as const

const workflowSteps = [
  {
    key: 'materials',
    title: '整理资料',
    description: '课程讲义集中归档，每个知识点都能回到它出现的原文。',
    signals: ['课程讲义', '知识片段', '原文出处'],
  },
  {
    key: 'review',
    title: '人工审核',
    description: 'AI 提取内容只作为候选，老师可以逐条核对、修改或拒绝。',
    signals: ['AI 候选', '老师核对', '确认入课'],
  },
  {
    key: 'path',
    title: '规划路径',
    description: '只根据确认过的内容安排学习顺序，复习时也能找到依据。',
    signals: ['知识基础', '当前目标', '下一步'],
  },
]
const folderItems = workflowSteps.map(step => ({ label: step.title, value: step.key }))
const reviewStages = ['课程原文', 'AI 候选', '老师审核', '正式课程']
const reviewActions = [
  { title: '核对来源', description: '对照课程原文，确认概念与上下文。' },
  { title: '修订候选', description: '调整表述，补足必要的知识关联。' },
  { title: '决定去留', description: '通过后进入课程；拒绝项不会入库。' },
]
const searchHighlights = [
  { title: '限定当前课程', description: '结果不会混入其他课程的知识。' },
  { title: '回看原文上下文', description: '从命中内容直接返回资料出处。' },
]
const learningPathSteps = [
  { title: '已有基础', description: '回看支撑当前目标的已确认知识。' },
  { title: '当前目标', description: '聚焦本次需要理解的课程内容。' },
  { title: '下一步', description: '沿着知识联系继续学习。' },
]

const reducedMotion = useReducedMotion()
const scrollRevealInitial = computed(() => reducedMotion.value
  ? false
  : { opacity: 0, y: motionTokens.distance.pageTransition })
const scrollRevealTarget = { opacity: 1, y: 0 }
const scrollRevealViewport = { once: true, amount: 0.1 } as const
const scrollRevealTransition = (index = 0) => ({
  duration: reducedMotion.value ? 0 : motionTokens.duration.landingScene,
  delay: reducedMotion.value ? 0 : motionTokens.duration.micro * index,
  ease: motionTokens.easing.out,
})
const splitTextFrom = computed(() => reducedMotion.value ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 })
const splitTextTo = { opacity: 1, y: 0 }
const splitTextDelay = computed(() => reducedMotion.value ? 0 : 36)
const splitTextDuration = computed(() => reducedMotion.value ? 0 : 1.15)
const splitCopyFrom = computed(() => reducedMotion.value
  ? { opacity: 1, y: 0 }
  : { opacity: 0, y: motionTokens.distance.pageTransition })
const splitCopyDelay = computed(() => reducedMotion.value ? 0 : motionTokens.stagger.textSplit * 1000)
const splitCopyDuration = computed(() => reducedMotion.value ? 0 : motionTokens.duration.landingScene)
const splitFadeFrom = computed(() => reducedMotion.value ? { opacity: 1 } : { opacity: 0 })
const splitFadeTo = { opacity: 1 }
const splitFadeDelay = computed(() => reducedMotion.value ? 0 : motionTokens.stagger.textSplit * 1000)
const splitFadeDuration = computed(() => reducedMotion.value ? 0 : motionTokens.duration.landingScene)
const heroStory = ref<HTMLElement | null>(null)
const workflowStory = ref<HTMLElement | null>(null)
const workflowScrollTrack = ref<HTMLElement | null>(null)
const activeWorkflowStepIndex = ref(0)
const workflowProgress = ref(0)
const workflowEntryProgress = ref(0)
const workflowStepProgress = ref(0)
const activeWorkflowStep = computed(() => workflowSteps[activeWorkflowStepIndex.value] ?? null)
const workflowStepInitial = computed(() => reducedMotion.value
  ? false
  : { opacity: 0, y: motionTokens.distance.surfaceEnter })
const workflowStepExit = computed(() => reducedMotion.value
  ? { opacity: 0 }
  : { opacity: 0, y: -motionTokens.distance.surfaceEnter })
const workflowStepTransition = computed(() => ({
  // AnimatePresence waits for exit before enter, so each half gets half the shared scene beat.
  duration: reducedMotion.value ? 0 : motionTokens.duration.landingScene / 2,
  ease: motionTokens.easing.out,
}))
const workflowStageStyle = computed(() => ({
  opacity: reducedMotion.value ? 1 : workflowEntryProgress.value,
}))
const heroConfigOneEnd = 0.74
const heroConfigTwoEnterEnd = 0.85
const heroConfigTwoOpenStart = 0.81
const heroConfigTwoExitStart = 0.92
const heroRevealTextThreshold = heroConfigOneEnd
const heroRevealTextReady = ref(false)
const heroConfigOneVisible = ref(true)
const heroFolderVisible = ref(false)
const heroFolderOpen = ref(false)
const heroRevealLines = ['AI 负责整理，', '老师决定哪些知识', '进入课程。']
const { scrollYProgress } = useScroll({
  target: heroStory,
  offset: ['start start', 'end end'],
})
const { scrollY: pageScrollY } = useScroll()
const landingScrollSpring = computed(() => reducedMotion.value
  ? { stiffness: 1_000_000, damping: 2_000, mass: 1 }
  : {
      stiffness: motionTokens.spring.landingScrollStiffness,
      damping: motionTokens.spring.landingScrollDamping,
      mass: motionTokens.spring.landingScrollMass,
    })
const heroVisualProgress = useSpring(scrollYProgress, landingScrollSpring)
const workflowVisualScrollY = useSpring(pageScrollY, landingScrollSpring)
const heroConfigOneProgress = useTransform(heroVisualProgress, [0, heroConfigOneEnd], [0, 1])
useMotionValueEvent(heroVisualProgress, 'change', updateHeroRevealFromScroll)
useMotionValueEvent(workflowVisualScrollY, 'change', updateWorkflowStepFromScroll)
onMounted(() => {
  updateHeroRevealFromScroll(heroVisualProgress.get())
  updateWorkflowStepFromScroll(workflowVisualScrollY.get())
})
const copyY = useTransform(heroVisualProgress, [0, 0.4, 1], [0, -24, -92])
const copyOpacity = useTransform(heroVisualProgress, [0, 0.12, 0.32, 0.52, 1], [1, 1, 0.7, 0, 0])
const revealY = useTransform(heroVisualProgress, [heroConfigOneEnd, heroConfigTwoEnterEnd, 0.9, heroConfigTwoExitStart, 1], [48, 0, 0, -10, -24])
const revealOpacity = useTransform(heroVisualProgress, [heroConfigOneEnd, heroConfigTwoEnterEnd, 0.9, heroConfigTwoExitStart, 1], [0, 1, 1, 0.55, 0])
const folderOpacity = useTransform(heroVisualProgress, [heroConfigOneEnd, heroConfigTwoEnterEnd, heroConfigTwoExitStart, 1], [0, 1, 1, 0])
const folderScaleByScroll = useTransform(heroVisualProgress, [heroConfigOneEnd, heroConfigTwoEnterEnd, heroConfigTwoExitStart, 1], [0.84, 1, 1, 0.78])

const copyStyle = computed(() => reducedMotion.value
  ? { y: 0, opacity: 1 }
  : { y: copyY, opacity: copyOpacity })
const revealStyle = computed(() => reducedMotion.value
  ? { y: 0, opacity: 0 }
  : { y: revealY, opacity: revealOpacity })
const folderStyle = computed(() => ({
  opacity: folderOpacity,
  scale: folderScaleByScroll,
}))

interface DotFieldApi {
  setPointer(clientX: number, clientY: number): void
  clearPointer(): void
}

const dotField = ref<DotFieldApi | null>(null)

function handleHeroPointer(event: PointerEvent) {
  if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
  dotField.value?.setPointer(event.clientX, event.clientY)
}

function clearHeroPointer() {
  dotField.value?.clearPointer()
}

function handleWorkflowStepSelect(index: number) {
  const step = workflowSteps[index]
  if (!step) return

  document.getElementById(`workflow-step-${step.key}`)?.scrollIntoView({
    behavior: reducedMotion.value ? 'auto' : 'smooth',
    block: 'start',
  })
}

function handleFolderSelect(value: string) {
  const index = workflowSteps.findIndex(step => step.key === value)
  if (index >= 0) handleWorkflowStepSelect(index)
}

function workflowSegmentProgress(index: number) {
  if (index < activeWorkflowStepIndex.value) return '100%'
  if (index > activeWorkflowStepIndex.value) return '0%'
  return `${workflowStepProgress.value * 100}%`
}

function updateWorkflowStepFromScroll(scrollPosition: number) {
  const section = workflowStory.value
  const scrollTrack = workflowScrollTrack.value
  if (!section || !scrollTrack || typeof window === 'undefined') return

  const sectionRect = section.getBoundingClientRect()
  const scrollTrackHeight = scrollTrack.getBoundingClientRect().height
  const headerHeight = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--landing-header-height'),
  ) || 0
  const stepPageHeight = scrollTrackHeight / workflowSteps.length
  const sectionStart = window.scrollY + sectionRect.top - headerHeight
  const entryDistance = window.innerHeight - headerHeight
  workflowEntryProgress.value = entryDistance > 0
    ? Math.min(1, Math.max(0, (scrollPosition - sectionStart + entryDistance) / entryDistance))
    : 1
  const workflowEnd = sectionStart + stepPageHeight * workflowSteps.length
  const hasReachedWorkflowEnd = scrollPosition >= workflowEnd - 1
  const progress = stepPageHeight > 0
    ? hasReachedWorkflowEnd
      ? 1
      : (scrollPosition - sectionStart) / (stepPageHeight * workflowSteps.length)
    : 0
  const boundedProgress = Math.min(1, Math.max(0, progress))
  const scaledProgress = boundedProgress * workflowSteps.length
  const nextIndex = Math.min(workflowSteps.length - 1, Math.floor(scaledProgress))

  workflowProgress.value = boundedProgress
  if (nextIndex !== activeWorkflowStepIndex.value) {
    activeWorkflowStepIndex.value = nextIndex
  }
  workflowStepProgress.value = nextIndex === workflowSteps.length - 1 && boundedProgress >= 1
    ? 1
    : scaledProgress - nextIndex
}

function updateHeroRevealFromScroll(progress: number) {
  heroConfigOneVisible.value = progress < heroConfigOneEnd
  heroFolderVisible.value = progress >= heroConfigOneEnd
  heroFolderOpen.value = progress >= heroConfigTwoOpenStart && progress < heroConfigTwoExitStart
  if (progress >= heroRevealTextThreshold) heroRevealTextReady.value = true
}

</script>

<template>
  <main class="landing-page">
    <header class="landing-header">
      <div class="landing-shell landing-header-inner">
        <RouterLink
          class="landing-brand"
          :to="routePaths.landing"
          :aria-label="PRODUCT_BRAND.name"
        >
          <AppBrandMark class="landing-brand-mark" />
          <span>{{ PRODUCT_BRAND.name }}</span>
        </RouterLink>

        <nav
          class="landing-nav"
          aria-label="页面导航"
        >
          <a href="#workflow">工作流程</a>
          <a href="#learning">学习体验</a>
        </nav>

        <div class="landing-header-actions">
          <ThemeToggle />
          <Button
            as-child
            variant="ghost"
            size="lg"
            class="landing-login-button"
          >
            <RouterLink :to="routePaths.login">
              登录
            </RouterLink>
          </Button>
        </div>
      </div>
    </header>

    <section
      id="landing-hero"
      ref="heroStory"
      class="landing-hero-story"
      :class="{ 'landing-hero-story--reduced': reducedMotion }"
      aria-labelledby="landing-hero-title"
      @pointermove="handleHeroPointer"
      @pointerleave="clearHeroPointer"
    >
      <div class="landing-hero-sticky">
        <div
          class="landing-hero-backdrop"
          aria-hidden="true"
        >
          <VueBitsDotField
            ref="dotField"
            :dot-radius="1"
            :dot-spacing="30"
            :cursor-radius="210"
            :bulge-strength="14"
          />
        </div>

        <div class="landing-shell landing-hero-layout">
          <motion.div
            class="landing-hero-copy"
            :style="copyStyle"
          >
            <SplitText
              :text="PRODUCT_BRAND.workspace"
              :from="splitCopyFrom"
              :to="splitTextTo"
              :delay="splitCopyDelay"
              :duration="splitCopyDuration"
              ease="power3.out"
              split-type="chars"
              tag="p"
              text-align="left"
              class-name="landing-eyebrow"
            />
            <LayoutGroup>
              <h1
                id="landing-hero-title"
                class="landing-hero-title"
              >
                <span class="landing-hero-title-line">
                  <SplitText
                    :text="heroTitlePrefix"
                    :from="splitTextFrom"
                    :to="splitTextTo"
                    :delay="splitTextDelay"
                    :duration="splitTextDuration"
                    ease="power3.out"
                    split-type="chars"
                    tag="span"
                    text-align="left"
                    class-name="landing-hero-title-copy"
                  />
                </span>
                <motion.span
                  class="landing-hero-title-line landing-hero-title-line--animated"
                  layout
                  :transition="heroTitleTransition"
                >
                  <motion.span
                    class="landing-hero-title-copy"
                    layout
                    :transition="heroTitleTransition"
                  >
                    <SplitText
                      :text="heroTitleLead"
                      :from="splitTextFrom"
                      :to="splitTextTo"
                      :delay="splitTextDelay"
                      :duration="splitTextDuration"
                      ease="power3.out"
                      split-type="chars"
                      tag="span"
                      text-align="left"
                      class-name="landing-hero-title-copy"
                    />
                  </motion.span>
                  <RotatingText
                    :texts="heroRotatingTexts"
                    main-class-name="landing-hero-rotating"
                    split-level-class-name="landing-hero-rotating-clip"
                    stagger-from="last"
                    :initial="{ y: '100%' }"
                    :animate="{ y: 0 }"
                    :exit="{ y: '-120%' }"
                    :stagger-duration="0.025"
                    :transition="heroTitleTransition"
                    :rotation-interval="2000"
                  />
                </motion.span>
              </h1>
            </LayoutGroup>
            <SplitText
              text="AI 整理课程资料，老师确认知识，再规划每一步学习。"
              :from="splitCopyFrom"
              :to="splitTextTo"
              :delay="splitCopyDelay"
              :duration="splitCopyDuration"
              ease="power3.out"
              split-type="chars"
              tag="p"
              text-align="left"
              class-name="landing-hero-description"
            />
            <div class="landing-hero-actions">
              <Button
                as-child
                size="xl"
                class="landing-create-button"
              >
                <RouterLink :to="routePaths.register">
                  开始创建课程
                </RouterLink>
              </Button>
              <a
                class="landing-workflow-link"
                href="#workflow"
              >
                了解工作流程
              </a>
            </div>
          </motion.div>

          <LandingKnowledgeExtraction
            v-if="heroConfigOneVisible"
            :progress="heroConfigOneProgress"
          />

          <motion.div
            v-if="heroFolderVisible"
            class="landing-hero-folder"
            :style="folderStyle"
          >
            <FolderFloat
              :items="folderItems"
              label="知序课程档案"
              sublabel="3 个工作步骤"
              trigger="none"
              :open="heroFolderOpen"
              :physics="!reducedMotion"
              :drift="0.28"
              folder-color="var(--kg-folder-back)"
              front-color="var(--kg-folder-front)"
              paper-color="var(--kg-workbench-surface-strong)"
              item-color="var(--kg-workbench-surface-strong)"
              item-text-color="var(--kg-workbench-foreground)"
              label-color="var(--kg-workbench-primary-foreground)"
              :width="276"
              :height="188"
              radius="var(--kg-apple-radius-control)"
              :spread="148"
              :lift="28"
              :tilt="5"
              :flap-angle="32"
              :rest-angle="10"
              :open-duration="reducedMotion ? 0 : motionTokens.duration.landingScene * 1000"
              :stagger="reducedMotion ? 0 : motionTokens.stagger.landingFolderItem * 1000"
              :bounce="0.16"
              class-name="landing-folder-float"
              @select="handleFolderSelect"
            />
          </motion.div>

          <motion.p
            class="landing-hero-reveal"
            :style="revealStyle"
            aria-hidden="true"
          >
            <span
              v-for="line in heroRevealTextReady ? heroRevealLines : []"
              :key="line"
              class="landing-hero-reveal-line"
            >
              <SplitText
                :text="line"
                :from="splitFadeFrom"
                :to="splitFadeTo"
                :delay="splitFadeDelay"
                :duration="splitFadeDuration"
                ease="power3.out"
                split-type="chars"
                tag="span"
                text-align="left"
                class-name="landing-hero-title-copy"
              />
            </span>
          </motion.p>
        </div>
      </div>
    </section>

    <section
      id="workflow"
      ref="workflowStory"
      class="landing-workflow"
      aria-labelledby="landing-workflow-title"
    >
      <div class="landing-shell landing-workflow-inner">
        <div
          class="landing-workflow-stage"
          :class="{ 'landing-workflow-stage--hidden': workflowProgress >= 1 }"
          :style="workflowStageStyle"
        >
          <div class="landing-workflow-stage-content">
            <div class="landing-workflow-intro">
              <SplitText
                id="landing-workflow-title"
                text="从课程原文，走到每一步学习。"
                :from="splitCopyFrom"
                :to="splitTextTo"
                :delay="splitCopyDelay"
                :duration="splitCopyDuration"
                ease="power3.out"
                split-type="chars"
                tag="h2"
                text-align="left"
              />
              <SplitText
                text="资料整理、人工审核、学习路径，三步连成完整流程；内容有出处，知识由老师确认。"
                :from="splitCopyFrom"
                :to="splitTextTo"
                :delay="splitCopyDelay"
                :duration="splitCopyDuration"
                ease="power3.out"
                split-type="chars"
                tag="p"
                text-align="left"
                class-name="landing-workflow-summary"
              />
            </div>

            <AnimatePresence
              mode="wait"
              :initial="false"
            >
              <motion.article
                v-if="activeWorkflowStep"
                id="landing-workflow-active-step"
                :key="activeWorkflowStep.key"
                class="landing-workflow-step"
                role="group"
                aria-roledescription="工作流程步骤"
                :aria-label="`第 ${activeWorkflowStepIndex + 1} 步：${activeWorkflowStep.title}`"
                :initial="workflowStepInitial"
                :animate="{ opacity: 1, y: 0 }"
                :exit="workflowStepExit"
                :transition="workflowStepTransition"
              >
                <span
                  class="landing-workflow-step-number"
                  aria-hidden="true"
                >0{{ activeWorkflowStepIndex + 1 }}</span>
                <div class="landing-workflow-step-copy">
                  <span class="landing-workflow-step-kicker">课程知识流程</span>
                  <h3>{{ activeWorkflowStep.title }}</h3>
                  <p>{{ activeWorkflowStep.description }}</p>
                </div>
                <div
                  class="landing-workflow-step-visual"
                  aria-hidden="true"
                >
                  <div
                    v-for="(signal, signalIndex) in activeWorkflowStep.signals"
                    :key="signal"
                    class="landing-workflow-step-signal"
                  >
                    <span>0{{ signalIndex + 1 }}</span>
                    <strong>{{ signal }}</strong>
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>

            <nav
              class="landing-workflow-stepper"
              aria-label="工作流程步骤"
            >
              <ol class="landing-workflow-stepper-list">
                <li
                  v-for="(step, index) in workflowSteps"
                  :key="step.key"
                >
                  <button
                    type="button"
                    :aria-label="`跳转到第 ${index + 1} 步：${step.title}`"
                    :aria-controls="activeWorkflowStep ? 'landing-workflow-active-step' : undefined"
                    :aria-current="index === activeWorkflowStepIndex ? 'step' : undefined"
                    @click="handleWorkflowStepSelect(index)"
                  >
                    <span class="landing-workflow-stepper-label">
                      <span>0{{ index + 1 }}</span>
                      <strong>{{ step.title }}</strong>
                    </span>
                    <span
                      class="landing-workflow-stepper-track"
                      aria-hidden="true"
                    >
                      <span
                        class="landing-workflow-stepper-fill"
                        :style="{ '--landing-workflow-fill': workflowSegmentProgress(index) }"
                      />
                    </span>
                  </button>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <ol
          ref="workflowScrollTrack"
          class="landing-workflow-scroll-track"
          aria-hidden="true"
        >
          <li
            v-for="step in workflowSteps"
            :id="`workflow-step-${step.key}`"
            :key="step.key"
            class="landing-workflow-scroll-step"
          />
        </ol>
      </div>
    </section>

    <section
      id="review"
      class="landing-review-story"
      aria-labelledby="landing-review-title"
    >
      <div class="landing-shell landing-review-inner">
        <div
          class="landing-review-copy"
        >
          <SplitText
            id="landing-review-title"
            text="AI 帮忙整理，老师决定什么成为课程知识。"
            :from="splitCopyFrom"
            :to="splitTextTo"
            :delay="splitCopyDelay"
            :duration="splitCopyDuration"
            ease="power3.out"
            split-type="chars"
            tag="h2"
            text-align="left"
          />
          <SplitText
            text="抽取结果会先作为待审核候选。老师可以逐条核对、修改或拒绝；只有确认后的内容，才进入正式课程。"
            :from="splitCopyFrom"
            :to="splitTextTo"
            :delay="splitCopyDelay"
            :duration="splitCopyDuration"
            ease="power3.out"
            split-type="chars"
            tag="p"
            text-align="left"
          />
        </div>

        <ol
          class="landing-review-sequence"
          aria-label="课程知识审核流程"
        >
          <motion.li
            v-for="(stage, index) in reviewStages"
            :key="stage"
            :initial="scrollRevealInitial"
            :while-in-view="scrollRevealTarget"
            :viewport="scrollRevealViewport"
            :transition="scrollRevealTransition(index)"
          >
            <span>0{{ index + 1 }}</span>
            <strong>{{ stage }}</strong>
          </motion.li>
        </ol>
        <div class="landing-review-decisions">
          <h3>审核时，老师可以逐条决定</h3>
          <ul>
            <motion.li
              v-for="(action, index) in reviewActions"
              :key="action.title"
              :initial="scrollRevealInitial"
              :while-in-view="scrollRevealTarget"
              :viewport="scrollRevealViewport"
              :transition="scrollRevealTransition(index)"
            >
              <strong>{{ action.title }}</strong>
              <span>{{ action.description }}</span>
            </motion.li>
          </ul>
        </div>
        <motion.p
          class="landing-review-note"
          :initial="scrollRevealInitial"
          :while-in-view="scrollRevealTarget"
          :viewport="scrollRevealViewport"
          :transition="scrollRevealTransition(reviewStages.length)"
        >
          未审核的候选不会直接进入正式知识内容。
        </motion.p>
      </div>
    </section>

    <div
      id="learning"
      class="landing-learning-story"
    >
      <section
        class="landing-learning-concept landing-learning-concept--search"
        aria-labelledby="landing-learning-search-title"
      >
        <div class="landing-shell landing-learning-concept-inner">
          <div
            class="landing-learning-copy"
          >
            <SplitText
              id="landing-learning-search-title"
              text="找到知识，也找到它的出处。"
              :from="splitCopyFrom"
              :to="splitTextTo"
              :delay="splitCopyDelay"
              :duration="splitCopyDuration"
              ease="power3.out"
              split-type="chars"
              tag="h2"
              text-align="left"
            />
            <SplitText
              text="从已确认的课程内容中搜索相关知识，沿着原文和上下文继续理解。每次查找，都能回到课程本身。"
              :from="splitCopyFrom"
              :to="splitTextTo"
              :delay="splitCopyDelay"
              :duration="splitCopyDuration"
              ease="power3.out"
              split-type="chars"
              tag="p"
              text-align="left"
            />
            <ul class="landing-learning-highlights">
              <li
                v-for="highlight in searchHighlights"
                :key="highlight.title"
              >
                <strong>
                  <SplitText
                    :text="highlight.title"
                    :from="splitFadeFrom"
                    :to="splitFadeTo"
                    :delay="splitFadeDelay"
                    :duration="splitFadeDuration"
                    ease="power3.out"
                    split-type="chars"
                    tag="span"
                    text-align="left"
                  />
                </strong>
                <SplitText
                  :text="highlight.description"
                  :from="splitFadeFrom"
                  :to="splitFadeTo"
                  :delay="splitFadeDelay"
                  :duration="splitFadeDuration"
                  ease="power3.out"
                  split-type="chars"
                  tag="span"
                  text-align="left"
                />
              </li>
            </ul>
          </div>
          <motion.div
            class="landing-learning-visual landing-learning-search-visual"
            :initial="scrollRevealInitial"
            :while-in-view="scrollRevealTarget"
            :viewport="scrollRevealViewport"
            :transition="scrollRevealTransition(1)"
          >
            <div class="landing-learning-search-scope">
              <span>搜索范围</span>
              <strong>当前课程</strong>
            </div>
            <div class="landing-learning-search-result">
              <span>匹配的课程知识</span>
              <strong>知识片段与相邻上下文</strong>
              <p>先看概念如何出现，再沿着原文继续理解。</p>
            </div>
            <div class="landing-learning-search-source">
              <span>资料来源</span>
              <strong>回到对应原文</strong>
            </div>
          </motion.div>
        </div>
      </section>

      <section
        id="learning-path"
        class="landing-learning-concept landing-learning-concept--path"
        aria-labelledby="landing-learning-path-title"
      >
        <div class="landing-shell landing-learning-concept-inner">
          <div
            class="landing-learning-copy"
          >
            <SplitText
              id="landing-learning-path-title"
              text="从当前目标出发，梳理学习顺序。"
              :from="splitCopyFrom"
              :to="splitTextTo"
              :delay="splitCopyDelay"
              :duration="splitCopyDuration"
              ease="power3.out"
              split-type="chars"
              tag="h2"
              text-align="left"
            />
            <SplitText
              text="根据老师确认过的知识联系，回看必要基础，再继续向下学习。每一步都有来由，也知道下一步是什么。"
              :from="splitCopyFrom"
              :to="splitTextTo"
              :delay="splitCopyDelay"
              :duration="splitCopyDuration"
              ease="power3.out"
              split-type="chars"
              tag="p"
              text-align="left"
            />
            <SplitText
              text="学习顺序来自课程中已确认的知识联系。"
              :from="splitFadeFrom"
              :to="splitFadeTo"
              :delay="splitFadeDelay"
              :duration="splitFadeDuration"
              ease="power3.out"
              split-type="chars"
              tag="p"
              text-align="left"
              class-name="landing-learning-assurance"
            />
          </div>
          <motion.ol
            class="landing-learning-visual landing-learning-path-visual"
            :initial="scrollRevealInitial"
            :while-in-view="scrollRevealTarget"
            :viewport="scrollRevealViewport"
            :transition="scrollRevealTransition(1)"
          >
            <motion.li
              v-for="(step, index) in learningPathSteps"
              :key="step.title"
              :initial="scrollRevealInitial"
              :while-in-view="scrollRevealTarget"
              :viewport="scrollRevealViewport"
              :transition="scrollRevealTransition(index)"
            >
              <span class="landing-learning-path-index">0{{ index + 1 }}</span>
              <div>
                <strong>{{ step.title }}</strong>
                <p>{{ step.description }}</p>
              </div>
            </motion.li>
          </motion.ol>
        </div>
      </section>
    </div>

    <div class="landing-final-page">
      <motion.section
        class="landing-next-step"
        aria-labelledby="landing-next-step-title"
        :initial="scrollRevealInitial"
        :while-in-view="scrollRevealTarget"
        :viewport="scrollRevealViewport"
        :transition="scrollRevealTransition()"
      >
        <div class="landing-shell landing-next-step-inner">
          <SplitText
            id="landing-next-step-title"
            text="让课程资料，真正走进学习。"
            :from="splitFadeFrom"
            :to="splitFadeTo"
            :delay="splitFadeDelay"
            :duration="splitFadeDuration"
            ease="power3.out"
            split-type="chars"
            tag="h2"
            text-align="left"
          />
          <Button
            as-child
            size="xl"
            class="landing-create-button"
          >
            <RouterLink :to="routePaths.register">
              开始创建课程
            </RouterLink>
          </Button>
        </div>
      </motion.section>

      <motion.footer
        class="landing-shell landing-footer"
        :initial="scrollRevealInitial"
        :while-in-view="scrollRevealTarget"
        :viewport="scrollRevealViewport"
        :transition="scrollRevealTransition()"
      >
        <RouterLink
          class="landing-footer-brand"
          :to="routePaths.landing"
        >
          <AppBrandMark class="landing-footer-mark" />
          <span>{{ PRODUCT_BRAND.name }}</span>
        </RouterLink>
        <span>让课程知识更有迹可循。</span>
      </motion.footer>
    </div>
  </main>
</template>

<style src="../styles/domains/landing-page.css"></style>
