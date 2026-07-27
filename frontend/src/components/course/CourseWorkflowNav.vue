<script setup lang="ts">
import { computed } from 'vue'
import AppCardLink from '../primitives/AppCardLink.vue'
import AppIcon from '../primitives/AppIcon.vue'

const props = defineProps<{
  courseId: number
  active: 'resources' | 'extraction' | 'graph'
  resourceCount: number
  nodeCount: number
}>()

const steps = computed(() => [
  {
    key: 'resources',
    index: '01',
    label: '准备资料',
    description: props.resourceCount ? `${props.resourceCount} 份资源已就绪` : '上传第一份课程资料',
    icon: 'resource',
    to: `/courses/${props.courseId}#resources`,
    complete: props.resourceCount > 0,
  },
  {
    key: 'extraction',
    index: '02',
    label: '抽取与审核',
    description: props.nodeCount ? `${props.nodeCount} 个知识点已确认` : '从资料提取知识',
    icon: 'extraction',
    to: `/courses/${props.courseId}#extraction`,
    complete: props.nodeCount > 0,
  },
  {
    key: 'graph',
    index: '03',
    label: '浏览知识图谱',
    description: props.nodeCount ? '查看结构与关系' : '完成审核后可浏览',
    icon: 'graph',
    to: `/courses/${props.courseId}/graph`,
    complete: false,
  },
] as const)
</script>

<template>
  <nav
    class="course-workflow-nav"
    aria-label="课程建设流程"
  >
    <AppCardLink
      v-for="step in steps"
      :key="step.key"
      class="course-workflow-step"
      :class="{ 'is-active': active === step.key, 'is-complete': step.complete }"
      :to="step.to"
      :label="step.label"
    >
      <span class="course-workflow-index">{{ step.index }}</span>
      <span class="course-workflow-icon"><AppIcon
        :name="step.icon"
        :size="18"
      /></span>
      <span class="course-workflow-copy">
        <strong>{{ step.label }}</strong>
        <small>{{ step.description }}</small>
      </span>
      <AppIcon
        name="next"
        :size="15"
      />
    </AppCardLink>
  </nav>
</template>
