<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  IconChevronRight,
  IconFileText,
  IconSearch,
  IconShare,
} from '@tabler/icons-vue'
import type { Course, DashboardMetricItem, DashboardNextAction } from '../../types'
import DashboardGlassCard from './DashboardGlassCard.vue'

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
    iconBg: 'bg-[#EBF2FE] dark:bg-blue-900/40',
    iconColor: 'text-blue-500 dark:text-blue-400',
    route: props.course ? `/courses/${props.course.id}/resources` : '/courses',
  },
  {
    id: 2,
    title: '抽取实体与关系',
    line1: '自动识别知识点、概念',
    line2: '及其关系',
    icon: IconShare,
    tone: 'purple',
    iconBg: 'bg-[#F2EDFE] dark:bg-purple-900/40',
    iconColor: 'text-purple-500 dark:text-purple-400',
    route: props.course ? `/courses/${props.course.id}/extraction` : '/courses',
  },
  {
    id: 3,
    title: '审核并优化',
    line1: '人工审核抽取结果',
    line2: '确保准确性',
    icon: IconSearch,
    tone: 'orange',
    iconBg: 'bg-[#FEEFE6] dark:bg-orange-900/40',
    iconColor: 'text-orange-500 dark:text-orange-400',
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
    class="dashboard-home-build relative z-10 mt-4 w-full"
    aria-labelledby="dashboard-home-build-title"
  >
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
        <DashboardGlassCard
          role="button"
          tabindex="0"
          :aria-current="step.state === 'active' ? 'step' : undefined"
          :data-state="step.state"
          class="stepper-step group relative flex items-center gap-3 p-3 cursor-pointer select-none hover:-translate-y-0.5 transition-all"
          :class="`stepper-step--${step.state}`"
          content-class="flex items-center gap-3 min-w-0"
          @click="handleStepClick(step)"
          @keydown.enter="handleStepClick(step)"
          @keydown.space.prevent="handleStepClick(step)"
        >
          <!-- Icon -->
          <div
            class="stepper-step__icon size-9 shrink-0 flex items-center justify-center shadow-xs"
            :class="[step.iconBg, step.iconColor]"
          >
            <component
              :is="step.icon"
              class="size-4 stroke-[1.8]"
            />
          </div>

          <!-- Text Content -->
          <div class="flex flex-col min-w-0 pr-2">
            <span class="text-[13px] font-bold text-slate-800 dark:text-slate-100 tracking-tight truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {{ step.title }}
            </span>
            <span class="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {{ step.line1 }} · {{ step.line2 }}
            </span>
          </div>
        </DashboardGlassCard>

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
  border: 1px solid var(--dashboard-home-step-icon-border);
  border-radius: var(--dashboard-home-step-icon-radius);
}
.stepper-step--active .stepper-step__icon {
  border-color: var(--dashboard-home-step-active-border);
  box-shadow: 0 0 0 3px var(--dashboard-home-step-active-surface), 0 8px 16px var(--dashboard-home-step-active-shadow);
}
.stepper-step--complete .stepper-step__icon {
  border-color: var(--dashboard-home-step-complete-border);
}
.stepper-step--upcoming .stepper-step__icon {
  border-color: var(--dashboard-home-step-upcoming-border);
}
.stepper-step:focus-visible {
  box-shadow: var(--dashboard-glass-focus-ring);
}
</style>
