<script setup lang="ts">
import { ArrowRight } from '@/components/icons/lucide-motion-adapter'
import type { GraphNode } from '../../types'
import AppCardLink from '../primitives/AppCardLink.vue'
import { Badge } from '../ui/badge'
import { nodeRoutes } from '@/lib/routes'

defineProps<{
  pathNodes: GraphNode[]
  targetNodeId?: number | null
}>()

</script>

<template>
  <section
    class="learning-path-timeline"
    aria-label="推荐学习顺序"
  >
    <header class="learning-path-sequence-header">
      <h2>{{ pathNodes.length === 1 ? '学习内容' : '推荐顺序' }}</h2>
      <span class="learning-path-sequence-count">
        <strong>{{ pathNodes.length }}</strong>
        <span>步</span>
      </span>
    </header>
    <ol class="path-step-list">
      <li
        v-for="(step, index) in pathNodes"
        :key="step.node_id"
        class="path-step"
        :class="{ 'is-target': step.node_id === targetNodeId, 'is-start': index === 0 }"
      >
        <span
          class="path-step-marker"
          aria-hidden="true"
        >{{ index + 1 }}</span>
        <AppCardLink
          :to="nodeRoutes.detail(step.node_id)"
          :label="`学习第 ${index + 1} 步：${step.label}`"
          class="path-step-card"
        >
          <div class="path-step-copy">
            <small class="path-step-kicker">
              <span>第 {{ index + 1 }} 步</span>
              <span v-if="index === 0 && pathNodes.length > 1">起点</span>
              <span
                v-if="step.node_id === targetNodeId"
                class="path-step-target"
              >目标</span>
              <span v-if="step.chapter">{{ step.chapter }}</span>
            </small>
            <div class="path-step-heading">
              <h3>{{ step.label }}</h3>
              <Badge variant="secondary">
                {{ step.type }}
              </Badge>
            </div>
            <p>{{ step.description || '查看知识点详情、关联关系和配套学习资源。' }}</p>
          </div>
          <ArrowRight
            class="path-step-arrow"
            aria-hidden="true"
          />
        </AppCardLink>
      </li>
    </ol>
  </section>
</template>
