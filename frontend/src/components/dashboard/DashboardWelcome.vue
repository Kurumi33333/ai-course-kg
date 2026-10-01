<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { IconArrowRight } from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import type { DashboardNextAction } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'

defineProps<{
  courseName: string
  nextAction: DashboardNextAction
}>()

const emit = defineEmits<{
  createTask: []
}>()

const { bindScope, pressButton } = useDashboardMotion()

function handleCreateTask() {
  emit('createTask')
}
</script>

<template>
  <header
    :ref="bindScope"
    class="dashboard-welcome-hero relative w-full flex items-start justify-between"
  >
    <div class="dashboard-welcome-content relative z-10">
      <h1 class="dashboard-welcome-title">
        下一步，从这里继续
      </h1>
      <p
        class="dashboard-welcome-course"
        :title="courseName"
      >
        <span>当前课程</span>
        <strong>{{ courseName }}</strong>
      </p>

      <p class="dashboard-welcome-desc">
        {{ nextAction.description }}
      </p>

      <div class="dashboard-welcome-actions">
        <RouterLink
          v-if="nextAction.kind === 'link'"
          class="dashboard-welcome-primary"
          :to="nextAction.href || '/courses'"
          @pointerdown="pressButton($event, true)"
          @pointerup="pressButton($event, false)"
          @pointercancel="pressButton($event, false)"
          @pointerleave="pressButton($event, false)"
        >
          <span>{{ nextAction.label }}</span>
          <IconArrowRight
            class="size-4 stroke-[2]"
            aria-hidden="true"
          />
        </RouterLink>

        <Button
          v-else
          type="button"
          variant="default"
          class="dashboard-welcome-primary"
          @pointerdown="pressButton($event, true)"
          @pointerup="pressButton($event, false)"
          @pointercancel="pressButton($event, false)"
          @pointerleave="pressButton($event, false)"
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
