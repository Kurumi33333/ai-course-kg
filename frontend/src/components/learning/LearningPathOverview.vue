<script setup lang="ts">
import {
  IconBook,
  IconNetwork,
  IconRoute,
  IconTarget,
} from '@tabler/icons-vue'
import { vSmoothCorner } from '../../directives/smoothCorner'

defineProps<{
  pathLength: number
  prerequisiteCount: number
  chapterCount: number
  targetType?: string
}>()
</script>

<template>
  <section
    v-smooth-corner
    class="workspace-section flex flex-col md:flex-row md:items-center justify-between gap-4"
  >
    <div class="space-y-0.5 min-w-[200px]">
      <strong class="text-sm font-bold text-foreground block">
        学习顺序已生成，共 {{ pathLength }} 步
      </strong>
      <small class="text-xs text-muted-foreground block">
        路径仅依据正式图谱中的前置关系生成，不虚构完成度。
      </small>
    </div>

    <div class="flex items-center gap-4 text-xs border-t md:border-t-0 md:border-l border-border/60 pt-3 md:pt-0 md:pl-5 shrink-0 flex-wrap">
      <div class="flex items-center gap-2">
        <IconRoute class="size-4 text-muted-foreground" />
        <div>
          <div class="font-mono text-foreground font-bold leading-none">
            {{ pathLength }} 步
          </div>
          <div class="text-2xs text-muted-foreground mt-0.5">
            推荐顺序
          </div>
        </div>
      </div>
      <span class="text-border">·</span>
      <div class="flex items-center gap-2">
        <IconNetwork class="size-4 text-muted-foreground" />
        <div>
          <div class="font-mono text-foreground font-bold leading-none">
            {{ prerequisiteCount }} 个
          </div>
          <div class="text-2xs text-muted-foreground mt-0.5">
            前置知识点
          </div>
        </div>
      </div>
      <span class="text-border">·</span>
      <div class="flex items-center gap-2">
        <IconBook class="size-4 text-muted-foreground" />
        <div>
          <div class="font-mono text-foreground font-bold leading-none">
            {{ chapterCount }} 章
          </div>
          <div class="text-2xs text-muted-foreground mt-0.5">
            涉及范围
          </div>
        </div>
      </div>
      <span class="text-border">·</span>
      <div class="flex items-center gap-2">
        <IconTarget class="size-4 text-muted-foreground" />
        <div>
          <div class="font-mono text-foreground font-bold leading-none">
            {{ targetType || '—' }}
          </div>
          <div class="text-2xs text-muted-foreground mt-0.5">
            目标类型
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
