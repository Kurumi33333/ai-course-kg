<script setup lang="ts">
import type { GraphNode } from '../../types'
import { Badge } from '../ui/badge'

defineProps<{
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
      <span class="learning-path-destination-label">本次目标</span>
      <div class="learning-path-destination-heading">
        <h2>{{ targetNode?.label || '课程知识' }}</h2>
        <Badge variant="outline">
          {{ targetNode?.type || '课程知识' }}
        </Badge>
      </div>
      <span
        v-if="targetNode?.chapter"
        class="learning-path-destination-chapter"
      >
        {{ targetNode.chapter }}
      </span>
      <p>{{ summary }}</p>
      <div class="learning-path-destination-actions">
        <slot name="actions" />
      </div>
    </div>
    <section
      class="learning-path-route-scale"
      aria-label="路线概况"
    >
      <h3>路线概况</h3>
      <dl class="learning-path-metrics">
        <div>
          <dt>先修知识</dt>
          <dd>
            <strong>{{ prerequisiteCount }}</strong>
            <span>个</span>
          </dd>
        </div>
        <div>
          <dt>覆盖章节</dt>
          <dd>
            <strong>{{ chapterCount }}</strong>
            <span>章</span>
          </dd>
        </div>
      </dl>
    </section>
  </section>
</template>
