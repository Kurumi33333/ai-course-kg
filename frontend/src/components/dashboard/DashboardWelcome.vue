<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { IconArrowRight } from '@/components/icons/lucide-motion-adapter'
import { Button } from '@/components/ui/button'
import CourseCover from '../course/CourseCover.vue'
import type { Course, DashboardNextActionView } from '../../types'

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
    class="dashboard-welcome-hero"
    aria-label="当前课程"
  >
    <div class="dashboard-welcome-cover">
      <CourseCover :course="course" />
    </div>

    <div class="dashboard-welcome-content">
      <p class="dashboard-welcome-eyebrow">
        课程工作台
      </p>
      <h1
        id="dashboard-welcome-title"
        class="dashboard-welcome-title"
      >
        {{ course.name }}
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
            <IconArrowRight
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
          <IconArrowRight
            class="size-4 stroke-[2]"
            aria-hidden="true"
          />
        </Button>
      </div>
    </div>
  </header>
</template>
