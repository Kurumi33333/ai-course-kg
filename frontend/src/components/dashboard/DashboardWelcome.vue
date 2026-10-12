<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowRight } from '@/components/icons/lucide-motion-adapter'
import { Button } from '@/components/ui/button'
import CourseCover from '../course/CourseCover.vue'
import LightfallBackground from '../motion/LightfallBackground.vue'
import FoldText from '../motion/FoldText.vue'
import type { Course, DashboardNextActionView } from '../../types'
import { vPointerSpotlight } from '@/directives/pointerSpotlight'

defineProps<{
  course: Course
  nextAction: DashboardNextActionView
}>()

const emit = defineEmits<{
  createTask: []
}>()

function handleCreateTask() {
  emit('createTask')
}
</script>

<template>
  <header
    v-pointer-spotlight
    class="dashboard-welcome-hero"
    aria-label="当前课程"
  >
    <LightfallBackground
      class="dashboard-welcome-ambience"
      :streak-count="3"
      :streak-width="1.1"
      :streak-length="1.1"
      :glow="1.05"
      :density="0.7"
      :twinkle="0.55"
      :opacity="0.78"
      :background-glow="0"
    />
    <div class="dashboard-welcome-cover">
      <CourseCover :course="course" />
    </div>

    <div class="dashboard-welcome-content">
      <p class="dashboard-welcome-eyebrow">
        课程工作台<span aria-hidden="true"> / </span>{{ course.code || '课程空间' }}
      </p>
      <h1
        id="dashboard-welcome-title"
        class="dashboard-welcome-title"
      >
        <FoldText :text="course.name" />
      </h1>

      <p class="dashboard-welcome-course-description">
        {{ course.description || '管理课程资料、抽取任务与已确认的知识图谱。' }}
      </p>
    </div>

    <div class="dashboard-welcome-next-step">
      <div class="dashboard-welcome-next-copy">
        <span class="dashboard-welcome-next-label">建议下一步</span>
        <p>{{ nextAction.description }}</p>
      </div>

      <div class="dashboard-welcome-actions">
        <Button
          v-if="nextAction.kind === 'link'"
          as-child
        >
          <RouterLink :to="nextAction.href">
            <span>{{ nextAction.label }}</span>
            <ArrowRight
              class="size-4 stroke-[2]"
              aria-hidden="true"
            />
          </RouterLink>
        </Button>

        <Button
          v-else
          type="button"
          variant="default"
          @click="handleCreateTask"
        >
          <span>{{ nextAction.label }}</span>
          <ArrowRight
            class="size-4 stroke-[2]"
            aria-hidden="true"
          />
        </Button>
      </div>
    </div>
  </header>
</template>
