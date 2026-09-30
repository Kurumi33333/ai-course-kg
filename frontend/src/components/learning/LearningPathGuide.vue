<script setup lang="ts">
import { IconArrowUpRight } from '@tabler/icons-vue'
import type { GraphNode } from '../../types'
import AppActionLink from '../primitives/AppActionLink.vue'

defineProps<{
  prerequisiteNodes: GraphNode[]
  targetNode: GraphNode | null
}>()
</script>

<template>
  <aside
    class="learning-path-guide"
    aria-label="学习准备与路线说明"
  >
    <section class="learning-path-guide-section">
      <h2>出发前</h2>
      <p class="learning-path-guide-description">
        先建立基础，再进入目标知识。
      </p>
      <ol
        v-if="prerequisiteNodes.length"
        class="path-prerequisite-list"
      >
        <li
          v-for="(prerequisite, index) in prerequisiteNodes"
          :key="prerequisite.node_id"
          class="path-prerequisite-item"
        >
          <span class="path-prerequisite-index">{{ String(index + 1).padStart(2, '0') }}</span>
          <div>
            <strong>{{ prerequisite.label }}</strong>
            <small>{{ prerequisite.chapter || prerequisite.type }}</small>
          </div>
        </li>
      </ol>
      <p
        v-else
        class="learning-path-guide-empty"
      >
        无需先修，可直接开始。
      </p>
      <AppActionLink
        v-if="prerequisiteNodes[0]"
        :to="`/nodes/${prerequisiteNodes[0].node_id}`"
        label="查看先修知识"
        icon="next"
        variant="outline"
      >
        查看先修知识
      </AppActionLink>
    </section>
    <section class="learning-path-guide-section learning-path-guide-method">
      <IconArrowUpRight
        class="size-5"
        aria-hidden="true"
      />
      <h2>顺序有依据</h2>
      <p class="learning-path-guide-description">
        每一步来自正式知识图谱的前置关系。路径表示学习顺序，不代表已经完成。
      </p>
      <dl class="learning-path-guide-facts">
        <div>
          <dt>目标章节</dt>
          <dd>{{ targetNode?.chapter || '暂未归类' }}</dd>
        </div>
        <div>
          <dt>学习时长</dt>
          <dd>以资源内容为准</dd>
        </div>
      </dl>
    </section>
  </aside>
</template>
