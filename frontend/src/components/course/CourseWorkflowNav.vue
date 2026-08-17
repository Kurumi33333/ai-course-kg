<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconCheck,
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
    class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5"
    aria-label="课程建设流程"
  >
    <template
      v-for="(step, idx) in steps"
      :key="step.key"
    >
      <RouterLink
        :to="step.to"
        class="group flex flex-1 items-center gap-3 rounded-xl border p-2.5 transition-all duration-150"
        :class="[
          active === step.key
            ? 'border-foreground bg-foreground text-background shadow-xs'
            : 'border-border/60 bg-card hover:bg-muted/50 text-foreground',
        ]"
      >
        <div
          class="flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors"
          :class="[
            active === step.key
              ? 'bg-background/20 text-background'
              : step.complete
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-muted text-muted-foreground',
          ]"
        >
          <IconCheck
            v-if="step.complete && active !== step.key"
            class="size-3.5 stroke-[2.5]"
          />
          <span v-else>{{ step.index }}</span>
        </div>

        <div class="min-w-0 flex-1">
          <div
            class="text-xs font-bold leading-none truncate"
            :class="active === step.key ? 'text-background' : 'text-foreground'"
          >
            {{ step.label }}
          </div>
          <div
            class="text-[10px] mt-1 truncate"
            :class="active === step.key ? 'text-background/70' : 'text-muted-foreground'"
          >
            {{ step.description }}
          </div>
        </div>
      </RouterLink>

      <IconArrowRight
        v-if="idx < steps.length - 1"
        class="hidden sm:block size-4 shrink-0 text-muted-foreground/40"
      />
    </template>
  </nav>
</template>

