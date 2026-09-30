<script setup lang="ts">
import { IconArrowRight } from '@tabler/icons-vue'
import type { GraphNode } from '../../types'
import AppCardLink from '../primitives/AppCardLink.vue'
import { Badge } from '../ui/badge'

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
    <div class="learning-path-section-heading">
      <div class="learning-path-section-copy">
        <h2>你的学习路线</h2>
        <p>依次展开知识，在每一步查看详情与关联资料。</p>
      </div>
      <span class="text-xs text-muted-foreground tabular-nums">
        共 {{ pathNodes.length }} 个节点
      </span>
    </div>

    <ol class="path-step-list">
      <li
        v-for="(step, index) in pathNodes"
        :key="step.node_id"
        :class="{ 'is-target': step.node_id === targetNodeId }"
      >
        <AppCardLink
          :to="`/nodes/${step.node_id}`"
          :label="`学习第 ${index + 1} 步：${step.label}`"
          class="path-step-card"
        >
          <span
            class="path-step-index"
            aria-hidden="true"
          >{{ String(index + 1).padStart(2, '0') }}</span>
          <div class="path-step-copy">
            <small class="path-step-chapter">
              {{ step.chapter || (index === 0 ? '起点' : `第 ${index + 1} 步`) }}
            </small>
            <div class="path-step-heading">
              <h3>{{ step.label }}</h3>
              <Badge :variant="step.node_id === targetNodeId ? 'default' : 'secondary'">
                {{ step.node_id === targetNodeId ? '最终目标' : step.type }}
              </Badge>
            </div>
            <p>{{ step.description || '查看知识点详情、关联关系和配套学习资源。' }}</p>
          </div>
          <span
            class="path-step-entry"
            aria-hidden="true"
          >
            <span>{{ step.node_id === targetNodeId ? '抵达目标' : '查看知识' }}</span>
            <IconArrowRight class="path-step-arrow" />
          </span>
        </AppCardLink>
      </li>
    </ol>
  </section>
</template>
