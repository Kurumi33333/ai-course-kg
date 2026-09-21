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
])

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
    class="dashboard-home-build mt-6 w-full"
    aria-labelledby="dashboard-home-build-title"
  >
    <!-- Section Title: 从课程资料开始，构建知识图谱 -->
    <h2
      id="dashboard-home-build-title"
      class="text-base sm:text-lg font-bold text-slate-900 tracking-tight"
    >
      从课程资料开始，构建知识图谱
    </h2>

    <!-- 3-Step Horizontal Cards Flow: strictly equal 1fr widths in CSS grid with generous breathing room -->
    <div class="dashboard-home-build-steps-grid mt-4.5 grid grid-cols-1 items-center gap-3 sm:gap-3.5 w-full">
      <template
        v-for="(step, index) in steps"
        :key="step.id"
      >
        <!-- Step Card (Strictly locked to h-[148px] with circular icon) -->
        <DashboardGlassCard
          role="button"
          tabindex="0"
          class="step-card group h-[148px] w-full p-5 hover:-translate-y-0.5 active:translate-y-0 transition-transform duration-200 cursor-pointer select-none"
          :data-dashboard-glass-tone="step.tone"
          content-class="h-full flex flex-col justify-between"
          @click="handleStepClick(step)"
          @keydown.enter="handleStepClick(step)"
          @keydown.space.prevent="handleStepClick(step)"
        >
          <div>
            <!-- Circular Pastel Icon Container matching reference design -->
            <div
              class="size-9 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-105 shadow-xs"
              :class="[step.iconBg, step.iconColor]"
            >
              <component
                :is="step.icon"
                class="size-4.5 stroke-[1.8]"
              />
            </div>

            <!-- Title -->
            <h3 class="mt-2.5 text-[14.5px] font-bold text-slate-900 dark:text-slate-100 tracking-tight group-hover:text-blue-600 transition-colors">
              {{ step.title }}
            </h3>

            <!-- Subtitle Description -->
            <p class="mt-1 text-xs text-slate-400 dark:text-slate-300 font-normal leading-snug break-keep">
              <span class="inline-block whitespace-nowrap">{{ step.line1 }}</span>
              <br>
              <span class="inline-block whitespace-nowrap">{{ step.line2 }}</span>
            </p>
          </div>
        </DashboardGlassCard>

        <!-- Flow Connector Arrow (centered between cards, hidden on mobile stack) -->
        <div
          v-if="index < steps.length - 1"
          class="connector-arrow hidden sm:flex items-center justify-center text-blue-300/80 px-1 shrink-0 select-none"
          aria-hidden="true"
        >
          <IconChevronRight class="size-4 stroke-[2.2]" />
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.step-card {
  outline: none;
}
.step-card:focus-visible {
  box-shadow: var(--dashboard-glass-focus-ring);
}
</style>
