<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import { courseRoutes } from '@/lib/routes'

const props = defineProps<{
  courseId: number
  active: 'resources' | 'extraction'
}>()

const steps = computed(() => {
  const currentIndex = props.active === 'resources' ? 0 : 1

  return [
    {
      key: 'resources',
      label: '资料',
      to: courseRoutes.resources(props.courseId),
      state: currentIndex > 0 ? 'complete' : 'current',
    },
    {
      key: 'extraction',
      label: '抽取任务',
      to: courseRoutes.extraction(props.courseId),
      state: currentIndex === 1 ? 'current' : 'upcoming',
    },
  ] as const
})
</script>

<template>
  <nav
    class="workspace-actions course-workflow-stepper"
    aria-label="课程资料与抽取"
  >
    <ol class="course-workflow-stepper__list">
      <li
        v-for="step in steps"
        :key="step.key"
        class="course-workflow-stepper__item"
        :data-state="step.state"
      >
        <Button
          as-child
          variant="ghost"
          class="course-workflow-stepper__button"
          :data-state="step.state"
        >
          <RouterLink
            :to="step.to"
            :aria-current="props.active === step.key ? 'page' : undefined"
          >
            <span class="course-workflow-stepper__label">{{ step.label }}</span>
          </RouterLink>
        </Button>
      </li>
    </ol>
  </nav>
</template>
