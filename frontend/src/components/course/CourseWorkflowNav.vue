<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import { RouterLink } from 'vue-router'
import {
  IconFileText,
  IconSparkles,
} from '@tabler/icons-vue'

const props = defineProps<{
  courseId: number
  active: 'resources' | 'extraction'
}>()

const steps = computed(() => [
  {
    key: 'resources',
    label: '准备资料',
    icon: IconFileText,
    to: `/courses/${props.courseId}/resources`,
  },
  {
    key: 'extraction',
    label: '抽取与审核',
    icon: IconSparkles,
    to: `/courses/${props.courseId}/extraction`,
  },
] as const)
</script>

<template>
  <nav
    class="workspace-actions"
    aria-label="课程建设流程"
  >
    <Button
      v-for="step in steps"
      :key="step.key"
      class="rounded-(--kg-apple-radius-control)"
      as-child
      :variant="active === step.key ? 'secondary' : 'ghost'"
    >
      <RouterLink
        :to="step.to"
        :aria-current="active === step.key ? 'page' : undefined"
      >
        <component
          :is="step.icon"
          data-icon="inline-start"
        />{{ step.label }}
      </RouterLink>
    </Button>
  </nav>
</template>
