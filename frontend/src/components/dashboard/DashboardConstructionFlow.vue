<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  IconChevronRight,
  IconFileText,
  IconSearch,
  IconShare,
} from '@/components/icons/lucide-motion-adapter'
import type { Course } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { courseRoutes } from '@/lib/routes'

const props = defineProps<{
  course: Course
}>()

const router = useRouter()
const { hoverCard } = useDashboardMotion()

const steps = computed(() => [
  {
    id: 1,
    title: '上传课程资源',
    line1: '支持 PDF / DOCX / TXT',
    line2: '自动识别内容',
    icon: IconFileText,
    route: courseRoutes.resources(props.course.id),
  },
  {
    id: 2,
    title: '识别课程知识',
    line1: '自动找出知识点和概念',
    line2: '整理它们之间的关系',
    icon: IconShare,
    route: courseRoutes.extraction(props.course.id),
  },
  {
    id: 3,
    title: '人工审核',
    line1: '检查知识点和关系',
    line2: '审核通过后进入正式知识图谱',
    icon: IconSearch,
    route: courseRoutes.review(props.course.id),
  },
].map((step) => ({
  ...step,
  state: step.id === 1 ? 'active' : 'upcoming',
})))

function handleStepClick(step: (typeof steps.value)[0]) {
  void router.push(step.route)
}

</script>

<template>
  <section
    class="dashboard-flow-section relative z-10 mt-4 w-full"
    aria-labelledby="dashboard-flow-section-title"
  >
    <!-- Keep the process label separate from the current next action above. -->
    <h2
      id="dashboard-flow-section-title"
      class="text-base sm:text-lg font-bold text-foreground tracking-tight"
    >
      课程建设流程
    </h2>

    <!-- 3-step strip: only the current action owns a surface; the other steps stay open. -->
    <div class="dashboard-flow-steps grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2 sm:gap-2 w-full mt-3">
      <template
        v-for="(step, index) in steps"
        :key="step.id"
      >
        <AppMaterialCard
          role="button"
          tabindex="0"
          :aria-current="step.state === 'active' ? 'step' : undefined"
          :data-state="step.state"
          class="dashboard-flow-step group relative flex items-center gap-3 p-3 cursor-pointer select-none"
          :class="`dashboard-flow-step--${step.state}`"
          content-class="flex items-center gap-3 min-w-0"
          @click="handleStepClick(step)"
          @pointerenter="hoverCard($event, true)"
          @pointerleave="hoverCard($event, false)"
          @keydown.enter="handleStepClick(step)"
          @keydown.space.prevent="handleStepClick(step)"
        >
          <!-- Icon -->
          <div class="dashboard-flow-step__icon rounded-md size-9 shrink-0 flex items-center justify-center">
            <component
              :is="step.icon"
              class="dashboard-flow-step__glyph size-4.5 stroke-[1.8]"
            />
          </div>

          <!-- Text Content -->
          <div class="flex flex-col min-w-0 pr-2">
            <span class="dashboard-flow-step__title text-[13px] font-bold text-foreground tracking-tight truncate">
              {{ step.title }}
            </span>
            <span class="dashboard-flow-step__detail text-muted-foreground mt-0.5">
              {{ step.line1 }} · {{ step.line2 }}
            </span>
          </div>
        </AppMaterialCard>

        <!-- Flow Connector Arrow -->
        <div
          v-if="index < steps.length - 1"
          class="dashboard-flow-connector hidden sm:flex items-center justify-center px-0.5 shrink-0 select-none text-muted-foreground/55"
          aria-hidden="true"
        >
          <IconChevronRight class="size-4 stroke-[2]" />
        </div>
      </template>
    </div>
  </section>
</template>
