<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import { RouterLink } from 'vue-router'
import {
  IconFileText,
  IconNetwork,
  IconSparkles,
} from '@tabler/icons-vue'

const props = defineProps<{
  courseId: number
  active: 'resources' | 'extraction' | 'graph'
  resourceCount: number
  nodeCount: number
}>()

const steps = computed(() => [
  {
    key: 'resources',
    index: '1',
    label: '准备资料',
    description: props.resourceCount ? `${props.resourceCount} 份资料就绪` : '上传首份资料',
    icon: IconFileText,
    to: `/courses/${props.courseId}/resources`,
    complete: props.resourceCount > 0,
  },
  {
    key: 'extraction',
    index: '2',
    label: '抽取与审核',
    description: props.nodeCount ? `${props.nodeCount} 知识点已确认` : '从资料提取知识',
    icon: IconSparkles,
    to: `/courses/${props.courseId}/extraction`,
    complete: props.nodeCount > 0,
  },
  {
    key: 'graph',
    index: '3',
    label: '浏览知识图谱',
    description: props.nodeCount ? '查看图谱结构' : '完成审核后浏览',
    icon: IconNetwork,
    to: `/courses/${props.courseId}/graph`,
    complete: false,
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
      class="rounded-(--kg-radius-signature)"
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
