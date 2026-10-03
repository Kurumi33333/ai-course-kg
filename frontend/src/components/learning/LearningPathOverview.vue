<script setup lang="ts">
import { IconRoute } from '@tabler/icons-vue'
import type { GraphNode } from '../../types'
import { Badge } from '../ui/badge'

defineProps<{
  pathLength: number
  prerequisiteCount: number
  chapterCount: number
  targetNode: GraphNode | null
  summary: string
}>()
</script>

<template>
  <section
    class="learning-path-overview"
    aria-label="学习目标与路线概况"
  >
    <div class="learning-path-destination">
      <div class="learning-path-destination-label">
        <IconRoute
          class="size-4"
          aria-hidden="true"
        />
        <span>本次学习目标</span>
        <Badge variant="outline">
          {{ targetNode?.type || '课程知识' }}
        </Badge>
      </div>
      <h2>{{ targetNode?.label || '课程知识' }}</h2>
      <p>{{ summary }}</p>
      <div class="learning-path-destination-actions">
        <slot name="actions" />
        <span>从基础出发，沿前置关系抵达目标</span>
      </div>
    </div>
    <div class="learning-path-route-scale">
      <div class="learning-path-route-card-heading">
        <IconRoute
          class="size-4"
          aria-hidden="true"
        />
        <span>路线概况</span>
      </div>
      <div class="learning-path-route-count">
        <strong>{{ String(pathLength).padStart(2, '0') }}</strong>
        <span>个知识节点<br>按前置关系依次学习</span>
      </div>
      <dl class="learning-path-metrics">
        <div>
          <dt>先修知识</dt>
          <dd>{{ prerequisiteCount }} 个</dd>
        </div>
        <div>
          <dt>覆盖章节</dt>
          <dd>{{ chapterCount }} 章</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
