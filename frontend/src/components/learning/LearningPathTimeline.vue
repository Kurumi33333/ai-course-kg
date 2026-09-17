<script setup lang="ts">
import { IconArrowRight } from '@tabler/icons-vue'
import type { GraphNode } from '../../types'
import { vSmoothCorner } from '../../directives/smoothCorner'
import AppCardLink from '../primitives/AppCardLink.vue'
import StatusBadge from '../primitives/StatusBadge.vue'

defineProps<{
  pathNodes: GraphNode[]
  targetNodeId?: number | null
}>()

function nodeTone(node: GraphNode, targetNodeId?: number | null) {
  if (node.node_id === targetNodeId) return 'success'
  return node.type === '章节' ? 'muted' : 'info'
}
</script>

<template>
  <section
    v-smooth-corner
    class="workspace-section lg:col-span-7 xl:col-span-8 flex flex-col space-y-4"
  >
    <div class="flex items-center justify-between border-b border-border/50 pb-3.5">
      <div class="space-y-0.5">
        <h2 class="text-base font-bold tracking-tight text-foreground">
          学习路线
        </h2>
        <p class="text-xs text-muted-foreground">
          点击任一步查看知识详情与关联资料
        </p>
      </div>
      <span class="text-xs font-mono text-muted-foreground">
        共 {{ pathNodes.length }} 个节点
      </span>
    </div>

    <ol class="path-step-list relative pl-6 space-y-4 before:absolute before:left-3.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-border/60">
      <li
        v-for="(step, index) in pathNodes"
        :key="step.node_id"
        class="relative group"
        :class="{ 'is-target': step.node_id === targetNodeId }"
      >
        <div class="absolute -left-6 top-4 flex size-4 -translate-x-1/2 items-center justify-center rounded-full bg-background ring-4 ring-background z-10">
          <div
            class="size-2.5 rounded-full transition-transform group-hover:scale-125"
            :class="[
              step.node_id === targetNodeId
                ? 'bg-amber-500 ring-2 ring-amber-500/30 animate-pulse'
                : index === 0
                  ? 'bg-foreground ring-2 ring-foreground/30'
                  : 'bg-muted-foreground/60'
            ]"
          />
        </div>

        <AppCardLink
          :to="`/nodes/${step.node_id}`"
          :label="`学习第 ${index + 1} 步：${step.label}`"
          class="flex items-start gap-3.5 rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-xs group-hover:bg-muted/15"
          :class="{ 'ring-1 ring-amber-500/30 border-amber-500/40 bg-amber-500/5': step.node_id === targetNodeId }"
        >
          <div
            class="flex size-7 shrink-0 items-center justify-center rounded-[var(--kg-apple-radius-control)] font-mono text-xs font-bold transition-colors mt-0.5"
            :class="[
              step.node_id === targetNodeId
                ? 'bg-amber-500 text-black shadow-xs font-bold'
                : index === 0
                  ? 'bg-foreground text-background shadow-xs font-bold'
                  : 'bg-muted text-muted-foreground border border-border/60',
            ]"
          >
            <span class="path-step-index">{{ index + 1 }}</span>
          </div>

          <div class="min-w-0 flex-1 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <span class="text-2xs font-mono text-muted-foreground block truncate">
                  {{ step.chapter || (index === 0 ? '第一步 · 起点' : `第 ${index + 1} 步`) }}
                </span>
                <h3 class="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                  {{ step.label }}
                </h3>
              </div>

              <StatusBadge
                :value="step.node_id === targetNodeId ? '最终目标' : step.type"
                :tone="step.node_id === targetNodeId ? 'warning' : nodeTone(step, targetNodeId)"
              />
            </div>

            <p class="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {{ step.description || '查看知识点详情、关联关系和配套学习资源。' }}
            </p>

            <div class="flex items-center gap-1 text-xs font-semibold text-muted-foreground group-hover:text-primary pt-0.5 transition-colors">
              <span class="path-step-open">进入学习此节点</span>
              <IconArrowRight class="size-3 transition-transform group-hover:translate-x-0.5" />
            </div>
          </div>
        </AppCardLink>
      </li>
    </ol>
  </section>
</template>
