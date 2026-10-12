<script setup lang="ts">
import { computed } from 'vue'
import { Motion } from 'motion-v'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Check } from '@/components/icons/lucide-motion-adapter'
import { motionTokens } from '@/design/motion'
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
      label: '准备资料',
      to: courseRoutes.resources(props.courseId),
      state: currentIndex > 0 ? 'complete' : 'current',
    },
    {
      key: 'extraction',
      label: '抽取与审核',
      to: courseRoutes.extraction(props.courseId),
      state: currentIndex === 1 ? 'current' : 'upcoming',
    },
  ] as const
})
</script>

<template>
  <nav
    class="workspace-actions course-workflow-stepper"
    aria-label="课程建设流程"
  >
    <ol class="course-workflow-stepper__list">
      <li
        v-for="(step, index) in steps"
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
            <span
              class="course-workflow-stepper__indicator"
              aria-hidden="true"
            >
              <Check
                v-if="step.state === 'complete'"
                class="size-3.5 stroke-[2.2]"
              />
              <span v-else>{{ index + 1 }}</span>
            </span>
            <span class="course-workflow-stepper__label">{{ step.label }}</span>
            <span class="sr-only">
              {{ step.state === 'complete' ? '已完成' : step.state === 'current' ? '当前步骤' : '待进行' }}
            </span>
          </RouterLink>
        </Button>
        <span
          v-if="index < steps.length - 1"
          class="course-workflow-stepper__connector"
          aria-hidden="true"
        >
          <Motion
            as="span"
            class="course-workflow-stepper__connector-fill"
            :initial="false"
            :animate="{ scaleX: step.state === 'complete' ? 1 : 0 }"
            :transition="{ duration: motionTokens.duration.quick, ease: motionTokens.easing.out }"
          />
        </span>
      </li>
    </ol>
  </nav>
</template>
