<script setup lang="ts">
import {
  IconBulb,
  IconCheck,
  IconDownload,
  IconNetwork,
  IconTarget,
} from '@tabler/icons-vue'
import type { GraphNode } from '../../types'
import { vSmoothCorner } from '../../directives/smoothCorner'
import AppActionLink from '../primitives/AppActionLink.vue'
import { Button } from '../ui/button'

defineProps<{
  prerequisiteNodes: GraphNode[]
  targetNode: GraphNode | null
  courseId: number | null
}>()

defineEmits<{
  export: []
}>()
</script>

<template>
  <aside class="lg:col-span-5 xl:col-span-4 space-y-5">
    <section
      v-smooth-corner
      class="workspace-section space-y-3.5"
    >
      <div class="flex items-center gap-3">
        <div class="flex size-8 items-center justify-center rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/40 text-foreground">
          <IconNetwork class="size-4.5" />
        </div>
        <div>
          <h2 class="text-sm font-bold text-foreground">
            开始前先掌握
          </h2>
          <p class="text-xs text-muted-foreground">
            建议优先掌握的前置知识
          </p>
        </div>
      </div>

      <ul
        v-if="prerequisiteNodes.length"
        class="path-prerequisite-list space-y-2"
      >
        <li
          v-for="prerequisite in prerequisiteNodes"
          :key="prerequisite.node_id"
          class="flex items-center gap-2.5 rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/30 p-2.5 text-xs"
        >
          <IconCheck class="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div class="min-w-0 flex-1">
            <strong class="font-semibold text-foreground block truncate">{{ prerequisite.label }}</strong>
            <small class="text-2xs text-muted-foreground block truncate">{{ prerequisite.type }} · {{ prerequisite.chapter || '正式图谱节点' }}</small>
          </div>
        </li>
      </ul>

      <p
        v-else
        class="text-xs text-muted-foreground p-3 rounded-[var(--kg-apple-radius-control)] border border-dashed border-border/60 bg-muted/20 text-center"
      >
        无需先修，可直接开始。
      </p>

      <AppActionLink
        v-if="prerequisiteNodes[0]"
        :to="`/nodes/${prerequisiteNodes[0].node_id}`"
        label="查看先修知识"
        icon="next"
        class="w-full justify-center"
      >
        查看先修知识
      </AppActionLink>
    </section>

    <section
      v-smooth-corner
      class="workspace-section space-y-4"
    >
      <div class="flex items-center gap-3">
        <div class="flex size-9 items-center justify-center rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/40 text-foreground">
          <IconTarget class="size-4.5" />
        </div>
        <div class="min-w-0 flex-1">
          <h2 class="text-sm font-bold text-foreground truncate">
            {{ targetNode?.label }}
          </h2>
          <p class="text-xs text-muted-foreground truncate">
            {{ targetNode?.description || '完成前置知识后，进入目标节点学习并查看相关资源。' }}
          </p>
        </div>
      </div>

      <dl class="rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/30 p-3.5 space-y-2 text-xs">
        <div class="flex justify-between">
          <dt class="text-muted-foreground">
            知识类型
          </dt>
          <dd class="font-medium text-foreground">
            {{ targetNode?.type }}
          </dd>
        </div>
        <div class="flex justify-between">
          <dt class="text-muted-foreground">
            所属章节
          </dt>
          <dd class="font-medium text-foreground">
            {{ targetNode?.chapter || '暂未归类' }}
          </dd>
        </div>
      </dl>

      <div class="flex items-start gap-2.5 p-3 rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/20 text-xs text-muted-foreground leading-relaxed">
        <IconBulb class="size-4 text-foreground shrink-0 mt-0.5" />
        <p class="text-xs">
          路径由正式图谱的前置关系生成，实际学习时长以资源内容为准。
        </p>
      </div>

      <Button
        variant="secondary"
        size="sm"
        class="w-full"
        @click="$emit('export')"
      >
        <IconDownload class="size-3.5" />
        <span>导出路径</span>
      </Button>
    </section>
  </aside>
</template>
