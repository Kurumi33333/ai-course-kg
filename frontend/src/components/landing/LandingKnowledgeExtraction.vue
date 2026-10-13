<script setup lang="ts">
import type { MotionValue } from 'motion-v'
import { computed, onMounted, ref, watch } from 'vue'
import { AnimatePresence, LayoutGroup, motion, useMotionValueEvent, useSpring, useTransform } from 'motion-v'
import AppMaterialCard from '@/components/primitives/AppMaterialCard.vue'
import { motionTokens } from '@/design/motion'
import { useReducedMotion } from '@/design/useReducedMotion'

const props = defineProps<{ progress: MotionValue<number> }>()
const reducedMotion = useReducedMotion()
const paperVisible = ref(true)
const extracted = ref(false)
const fragmentVisible = ref(false)
const graphVisible = ref(false)
const scrollTimeline: Record<'highlight' | 'fragmentEntry' | 'paperExit' | 'squeeze' | 'nodeMorph', [number, number]> = {
  highlight: [0.08, 0.23],
  fragmentEntry: [0.32, 0.47],
  paperExit: [0.32, 0.47],
  squeeze: [0.55, 0.7],
  nodeMorph: [0.7, 0.96],
}

const springOptions = computed(() => ({
  stiffness: motionTokens.spring.conceptMorphStiffness,
  damping: motionTokens.spring.conceptMorphDamping,
  mass: motionTokens.spring.conceptMorphMass,
}))
const layoutTransition = computed(() => reducedMotion.value
  ? { duration: motionTokens.duration.reduced }
  : { type: 'spring' as const, ...springOptions.value })
const highlightProgress = useSpring(
  useTransform(props.progress, scrollTimeline.highlight, [0, 1]),
  springOptions,
)
const paperOpacity = useTransform(props.progress, scrollTimeline.paperExit, [1, 0])
const paperScale = useSpring(useTransform(props.progress, scrollTimeline.paperExit, [1, 0.97]), springOptions)
const fragmentOpacity = useTransform(
  props.progress,
  [scrollTimeline.fragmentEntry[0], scrollTimeline.fragmentEntry[1], 1],
  [0, 1, 1],
)
const conceptMorph = useSpring(
  useTransform(props.progress, scrollTimeline.squeeze, [0, 1]),
  springOptions,
)
const conceptFontSize = useTransform(conceptMorph, [0, 1], [28, 18])
const conceptPaddingX = useTransform(conceptMorph, [0, 1], [4, 12])
const conceptPaddingY = useTransform(conceptMorph, [0, 1], [2, 8])
const conceptRadius = useTransform(conceptMorph, [0, 1], [4, 14])
const relationOpacity = useTransform(props.progress, scrollTimeline.nodeMorph, [0, 1])

const paperStyle = computed(() => reducedMotion.value
  ? { opacity: 1 }
  : { opacity: paperOpacity, scale: paperScale })
const highlightStyle = computed(() => ({ scaleX: reducedMotion.value ? 1 : highlightProgress }))
const fragmentStyle = computed(() => reducedMotion.value
  ? { opacity: 1 }
  : { opacity: fragmentOpacity })
const conceptNodeStyle = computed(() => reducedMotion.value
  ? {
      fontSize: 18,
      paddingInline: 12,
      paddingBlock: 8,
      borderRadius: 14,
    }
  : {
      fontSize: conceptFontSize,
      paddingInline: conceptPaddingX,
      paddingBlock: conceptPaddingY,
      borderRadius: conceptRadius,
    })
const relationStyle = computed(() => ({ opacity: reducedMotion.value ? 1 : relationOpacity }))
const relationPathStyle = computed(() => ({
  opacity: reducedMotion.value ? 1 : relationOpacity,
  pathLength: reducedMotion.value ? 1 : relationOpacity,
}))

function updateExtractionState(progress: number) {
  if (reducedMotion.value) {
    const hasExtracted = progress >= scrollTimeline.fragmentEntry[0]
    paperVisible.value = !hasExtracted
    extracted.value = hasExtracted
    fragmentVisible.value = hasExtracted && progress < 1
    graphVisible.value = progress >= scrollTimeline.nodeMorph[0]
    return
  }

  paperVisible.value = progress < scrollTimeline.paperExit[1]
  extracted.value = progress >= scrollTimeline.fragmentEntry[0]
  fragmentVisible.value = progress >= scrollTimeline.fragmentEntry[0] && progress < 1
  graphVisible.value = progress >= scrollTimeline.nodeMorph[0]
}

useMotionValueEvent(props.progress, 'change', updateExtractionState)
onMounted(() => updateExtractionState(props.progress.get()))
watch(reducedMotion, () => updateExtractionState(props.progress.get()))
</script>

<template>
  <div
    class="landing-hero-extraction"
    aria-hidden="true"
  >
    <LayoutGroup id="landing-hero-extraction">
      <AnimatePresence :initial="false">
        <motion.div
          v-if="paperVisible"
          key="landing-source-paper"
          class="landing-hero-paper-motion"
          :initial="false"
          :style="paperStyle"
        >
          <AppMaterialCard
            class="landing-hero-paper"
            content-class="landing-hero-paper-content"
          >
            <header class="landing-hero-paper-meta">
              <span class="landing-hero-paper-source">课程讲义</span>
              <span>教育心理学 · 第 04 页</span>
            </header>

            <blockquote class="landing-hero-paper-quote">
              <p>学习新内容时，我们并不是把它孤立地记住。</p>
              <p>我们会先从已有经验里找到熟悉的部分，</p>
              <p>再尝试说明新旧知识之间的关系。</p>
              <p class="landing-hero-paper-selection-line">
                <motion.span
                  v-if="!extracted"
                  layout-id="landing-hero-concept"
                  class="landing-hero-concept-mark"
                  :transition="layoutTransition"
                >
                  <motion.span
                    class="landing-hero-concept-fill"
                    :style="highlightStyle"
                  />
                  <span class="landing-hero-concept-text">知识之间的联系</span>
                </motion.span>
                <span
                  v-else
                  class="landing-hero-concept-placeholder"
                >知识之间的联系</span>
              </p>
              <p>当这种联系能够被清楚地解释，</p>
              <p>新的知识才会融入原有的认知结构。</p>
              <p>之后，我们能在不同的问题情境里再次调取，</p>
              <p>把它用于理解和解决新的问题。</p>
            </blockquote>

            <footer class="landing-hero-paper-footer">
              <span>原文有出处</span>
              <span>知识由老师确认</span>
            </footer>
          </AppMaterialCard>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence :initial="false">
        <motion.div
          v-if="fragmentVisible"
          key="landing-extracted-fragment"
          class="landing-hero-extracted-fragment"
          :initial="false"
          :style="fragmentStyle"
        >
          <motion.span
            layout-id="landing-hero-concept"
            class="landing-hero-concept-mark landing-hero-concept-mark--extracted"
            :transition="layoutTransition"
            :style="conceptNodeStyle"
          >
            <span class="landing-hero-concept-text">知识之间的联系</span>
          </motion.span>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence :initial="false">
        <motion.div
          v-if="graphVisible"
          key="landing-knowledge-relations"
          class="landing-hero-node-graph"
          :initial="false"
        >
          <svg
            class="landing-hero-node-connections"
            viewBox="0 0 520 360"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <motion.path
              d="M188 154C166 132 143 113 112 97"
              :style="relationPathStyle"
            />
            <motion.path
              d="M332 206C353 225 380 244 408 258"
              :style="relationPathStyle"
            />
          </svg>

          <motion.span
            class="landing-hero-node-related landing-hero-node-related--experience"
            :style="relationStyle"
          >
            <span class="landing-hero-node-point landing-hero-node-point--related" />
            <span>已有经验</span>
          </motion.span>
          <motion.span
            class="landing-hero-node-related landing-hero-node-related--transfer"
            :style="relationStyle"
          >
            <span class="landing-hero-node-point landing-hero-node-point--related" />
            <span>情境迁移</span>
          </motion.span>
        </motion.div>
      </AnimatePresence>
    </LayoutGroup>
  </div>
</template>
