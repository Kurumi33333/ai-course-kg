<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { AnimatePresence, motion } from 'motion-v'
import { ArrowRight } from '@/components/icons/lucide-motion-adapter'
import { Spinner } from '@/components/ui/spinner'
import { Button } from '../ui/button'
import { courseRoutes } from '@/lib/routes'
import { useReducedMotion } from '../../design/useReducedMotion'
import { motionTokens } from '../../design/motion'
import {
  extractionLiveFindings,
  extractionStages,
  extractionTaskProgress,
  extractionTaskStage,
  isExtractionTaskCompleted,
  isExtractionTaskInProgress,
  pendingCandidateCount,
} from '../../domain/extractionTaskModel'
import type { ExtractionTask, Resource } from '../../types'

const props = defineProps<{
  tasks: ExtractionTask[]
  resources: Resource[]
}>()

const reducedMotion = useReducedMotion()

// The sheet is an abstract page of the source; its lines are only a reading gauge.
const sheetLines = [92, 78, 86, 64, 90, 72, 84, 58, 76, 66]
const markOrder = [1, 4, 6, 2, 8, 0, 5, 9, 3, 7]

const activeTask = computed(() => (
  props.tasks
    .filter((task) => isExtractionTaskInProgress(task.status))
    .sort((a, b) => b.id - a.id)[0] ?? null
))

// A run that was just watched finishing keeps its moment until it is dismissed.
const finishedTask = ref<ExtractionTask | null>(null)
const previousStatus = new Map<number, ExtractionTask['status']>()
watch(() => props.tasks, (tasks) => {
  for (const task of tasks) {
    const before = previousStatus.get(task.id)
    if (before && isExtractionTaskInProgress(before) && isExtractionTaskCompleted(task.status)) {
      finishedTask.value = task
    }
    previousStatus.set(task.id, task.status)
  }
}, { immediate: true, deep: true })

const shownTask = computed(() => activeTask.value ?? finishedTask.value)
const isFinished = computed(() => !activeTask.value && finishedTask.value !== null)

const resourceName = computed(() => {
  const task = shownTask.value
  if (!task) return ''
  return props.resources.find((item) => item.id === task.resource_id)?.original_filename ?? `资源 #${task.resource_id}`
})
const percent = computed(() => {
  if (isFinished.value) return 100
  return activeTask.value ? extractionTaskProgress(activeTask.value)?.percent ?? 0 : 0
})
const stage = computed(() => (shownTask.value ? extractionTaskStage(shownTask.value) : 0))
const stageLabel = computed(() => extractionStages[Math.min(stage.value, extractionStages.length - 1)])
// The live note moves on (e.g. to validation), so keep the furthest findings seen for this run.
const findings = ref({ taskId: 0, count: 0, names: [] as string[] })
watch(activeTask, (task) => {
  if (!task) return
  const live = extractionLiveFindings(task)
  if (findings.value.taskId !== task.id) findings.value = { taskId: task.id, count: 0, names: [] }
  if (live.count >= findings.value.count && live.names.length) findings.value = { taskId: task.id, ...live }
}, { immediate: true, deep: true })
const note = computed(() => activeTask.value?.progress_note || '正在阅读资料…')
const pendingReview = computed(() => (finishedTask.value ? pendingCandidateCount(finishedTask.value) : 0))

const readLines = computed(() => Math.round((percent.value / 100) * sheetLines.length))
const markedLines = computed(() => {
  const wanted = isFinished.value
    ? Math.min(markOrder.length, Math.max(3, Math.ceil((finishedTask.value?.candidate_node_count ?? 0) / 6)))
    : Math.min(markOrder.length, findings.value.count)
  return new Set(markOrder.filter((line) => line < readLines.value).slice(0, wanted))
})

// The card opens its own room in the page instead of pushing the list down in one frame.
const shellTransition = computed(() => ({
  duration: reducedMotion.value ? 0 : motionTokens.duration.standard,
  ease: motionTokens.easing.out,
}))
const shellInitial = computed(() => (reducedMotion.value ? false : { height: 0, opacity: 0 }))
const cardInitial = computed(() => (
  reducedMotion.value ? false : { y: motionTokens.distance.surfaceEnter, opacity: 0 }
))

const sealInitial = computed(() => (
  reducedMotion.value ? false : { opacity: 0, scale: 1.4, rotate: 0 }
))
const sealTransition = computed(() => ({
  duration: reducedMotion.value ? 0 : motionTokens.duration.standard,
  ease: motionTokens.easing.out,
}))

// Count-up for the result figures; instant under reduced motion.
const shownNodes = ref(0)
const shownRelations = ref(0)
let frame = 0
watch(finishedTask, (task) => {
  cancelAnimationFrame(frame)
  if (!task) return
  const nodes = task.candidate_node_count
  const relations = task.candidate_relation_count
  if (reducedMotion.value) {
    shownNodes.value = nodes
    shownRelations.value = relations
    return
  }
  const started = performance.now()
  const span = motionTokens.duration.slow * 2000
  const tick = (now: number) => {
    const t = Math.min(1, (now - started) / span)
    const eased = 1 - (1 - t) ** 3
    shownNodes.value = Math.round(nodes * eased)
    shownRelations.value = Math.round(relations * eased)
    if (t < 1) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}, { immediate: true })
onBeforeUnmount(() => cancelAnimationFrame(frame))

function dismiss() {
  finishedTask.value = null
}
</script>

<template>
  <AnimatePresence :initial="false">
    <motion.div
      v-if="shownTask"
      key="extraction-ritual"
      class="extraction-ritual-shell"
      :initial="shellInitial"
      :animate="{ height: 'auto', opacity: 1 }"
      :exit="{ height: 0, opacity: 0 }"
      :transition="shellTransition"
    >
      <motion.section
        class="extraction-ritual"
        :data-state="isFinished ? 'done' : 'running'"
        :aria-label="isFinished ? '抽取完成' : '抽取进行中'"
        :initial="cardInitial"
        :animate="{ y: 0, opacity: 1 }"
        :exit="{ y: 0, opacity: 0 }"
        :transition="shellTransition"
      >
        <div
          class="extraction-ritual__sheet"
          aria-hidden="true"
        >
          <div
            class="extraction-ritual__page"
            :style="{ '--ritual-scan': percent / 100 }"
          >
            <span
              v-for="(width, index) in sheetLines"
              :key="index"
              class="extraction-ritual__line"
              :data-read="index < readLines"
              :data-marked="markedLines.has(index)"
              :style="{ '--ritual-line-width': `${width}%` }"
            />
            <span
              v-if="!isFinished"
              class="extraction-ritual__scan"
            />
          </div>
          <motion.div
            v-if="isFinished"
            class="extraction-ritual__seal"
            :initial="sealInitial"
            :animate="{ opacity: 1, scale: 1 }"
            :transition="sealTransition"
          >
            <span>已抽取</span>
          </motion.div>
        </div>

        <div class="extraction-ritual__body">
          <div class="extraction-ritual__head">
            <div class="extraction-ritual__title">
              <p class="extraction-ritual__eyebrow">
                <template v-if="isFinished">
                  抽取完成
                </template>
                <template v-else>
                  第 {{ Math.min(stage + 1, extractionStages.length) }} / {{ extractionStages.length }} 步 · {{ stageLabel }}
                </template>
              </p>
              <h3>{{ resourceName }}</h3>
            </div>
            <p
              v-if="!isFinished"
              class="extraction-ritual__percent"
            >
              {{ percent }}<small>%</small>
            </p>
          </div>

          <template v-if="!isFinished">
            <p
              class="extraction-ritual__note"
              aria-live="polite"
            >
              <Spinner class="extraction-ritual__dots" />
              <Transition
                name="extraction-ritual-fade"
                mode="out-in"
              >
                <span :key="note">{{ note }}</span>
              </Transition>
            </p>
            <TransitionGroup
              v-if="findings.names.length"
              tag="ul"
              name="extraction-ritual-fade"
              class="extraction-ritual__findings"
              aria-label="刚识别到的知识点"
            >
              <li
                v-for="name in findings.names"
                :key="name"
              >
                {{ name }}
              </li>
            </TransitionGroup>
            <div
              class="extraction-ritual__track"
              role="progressbar"
              aria-label="抽取进度"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="percent"
            >
              <span
                v-for="(label, index) in extractionStages"
                :key="label"
                class="extraction-ritual__segment"
                :data-status="index < stage ? 'done' : index === stage ? 'active' : 'todo'"
              />
            </div>
          </template>

          <template v-else>
            <dl class="extraction-ritual__figures">
              <div>
                <dd>{{ shownNodes }}</dd>
                <dt>个知识点</dt>
              </div>
              <div>
                <dd>{{ shownRelations }}</dd>
                <dt>条关系</dt>
              </div>
            </dl>
            <div class="extraction-ritual__footer">
              <p>
                {{ pendingReview > 0 ? `${pendingReview} 项候选等你确认，通过后才会进入正式图谱。` : '这次的候选都已处理。' }}
              </p>
              <div class="extraction-ritual__actions">
                <Button
                  variant="ghost"
                  size="sm"
                  @click="dismiss"
                >
                  收起
                </Button>
                <Button
                  v-if="pendingReview > 0"
                  as-child
                  size="sm"
                >
                  <RouterLink :to="courseRoutes.review(shownTask.course_id, shownTask.id)">
                    <span>开始审核</span>
                    <ArrowRight aria-hidden="true" />
                  </RouterLink>
                </Button>
              </div>
            </div>
          </template>
        </div>
      </motion.section>
    </motion.div>
  </AnimatePresence>
</template>

<style scoped src="./ExtractionRitual.css" />
