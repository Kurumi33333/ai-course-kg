<script setup lang="ts">
import { getGraphNodeCategoryColor } from '../../design/graphTheme'
import type { RelatedGraphNode } from '../../domain/graphModel'
import type { GraphNode, GraphNodeDetail } from '../../types'
import AppIconButton from '../primitives/AppIconButton.vue'
import AppTextLink from '../primitives/AppTextLink.vue'
import ErrorState from '../primitives/ErrorState.vue'
import { Spinner } from '../ui/spinner'
import { nodeRoutes } from '@/lib/routes'

const props = defineProps<{
  selectedNode: GraphNode
  selectedNodeDetail: GraphNodeDetail | null
  relatedNodes: RelatedGraphNode[]
  loading: boolean
  error: string
}>()

const emit = defineEmits<{
  close: []
}>()

function nodeCategoryColor(type?: string) {
  return getGraphNodeCategoryColor(type || '概念')
}
</script>

<template>
  <section
    class="graph-inspector-section"
    aria-label="选中知识点"
  >
    <header class="graph-inspector-header">
      <div class="graph-inspector-meta">
        <span
          class="graph-category-badge"
          :style="{
            backgroundColor: `${nodeCategoryColor(props.selectedNodeDetail?.type || props.selectedNode.type)}18`,
            color: nodeCategoryColor(props.selectedNodeDetail?.type || props.selectedNode.type),
            borderColor: `${nodeCategoryColor(props.selectedNodeDetail?.type || props.selectedNode.type)}36`,
          }"
        >
          <i
            class="graph-badge-dot"
            :style="{ backgroundColor: nodeCategoryColor(props.selectedNodeDetail?.type || props.selectedNode.type) }"
          />
          {{ props.selectedNodeDetail?.type || props.selectedNode.type || '知识点' }}
        </span>
        <h2 class="graph-inspector-title">
          {{ props.selectedNodeDetail?.name || props.selectedNode.label }}
        </h2>
        <span
          v-if="props.selectedNodeDetail?.chapter || props.selectedNode.chapter"
          class="graph-focus-chapter"
        >
          {{ props.selectedNodeDetail?.chapter || props.selectedNode.chapter }}
        </span>
      </div>
      <AppIconButton
        class="graph-inspector-close"
        icon="x"
        label="关闭知识点详情"
        variant="ghost"
        @click="emit('close')"
      />
    </header>

    <div
      class="graph-inspector-content"
      aria-live="polite"
      :aria-busy="props.loading"
    >
      <p
        v-if="props.loading"
        class="graph-detail-loading"
      >
        <Spinner />正在加载知识点…
      </p>
      <ErrorState
        v-else-if="props.error"
        :message="props.error"
      />
      <p
        v-else
        class="graph-inspector-description"
      >
        {{ props.selectedNodeDetail?.description || '暂无知识点描述。' }}
      </p>

      <section
        v-if="!props.loading && !props.error && props.relatedNodes.length"
        class="graph-inspector-related"
        aria-label="关联知识点"
      >
        <h3>关联知识点</h3>
        <ul>
          <li
            v-for="node in props.relatedNodes"
            :key="node.id"
            class="graph-related-chip"
          >
            <i
              class="graph-badge-dot"
              :style="{ backgroundColor: nodeCategoryColor(node.type) }"
              aria-hidden="true"
            />
            {{ node.name }}
          </li>
        </ul>
      </section>
    </div>

    <footer class="graph-inspector-footer">
      <AppTextLink
        :to="nodeRoutes.detail(props.selectedNode.node_id)"
        label="查看完整知识点"
        class="graph-inspector-full-link"
      >
        查看完整知识点
      </AppTextLink>
    </footer>
  </section>
</template>
