<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppTab from '../components/primitives/AppTab.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { graphDesign, graphPalette } from '../design/tokens'
import { useCourseStore } from '../stores/course.store'
import type { GraphNode, GraphResponse, SearchResult } from '../types'

type SearchPreviewNode = GraphNode & {
  x: number
  y: number
  color: string
  size: [number, number]
  central?: boolean
}

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const query = ref(typeof route.query.q === 'string' ? route.query.q : '深度学习')
const loading = ref(false)
const error = ref('')
const searched = ref(false)
const results = ref<SearchResult[]>([])
const graph = ref<GraphResponse>({ nodes: [], edges: [] })
const activeType = ref('全部')

const currentCourse = computed(() =>
  [...courseStore.courses].sort((a, b) => b.node_count - a.node_count || a.id - b.id)[0] || null,
)
const nodeMap = computed(() => new Map(graph.value.nodes.map((node) => [node.node_id, node])))
const typeTabs = computed(() => {
  const counts = new Map<string, number>()
  for (const item of results.value) counts.set(item.type, (counts.get(item.type) || 0) + 1)
  return [
    { label: '全部', count: results.value.length },
    ...Array.from(counts, ([label, count]) => ({ label, count })),
  ]
})
const visibleResults = computed(() =>
  activeType.value === '全部'
    ? results.value
    : results.value.filter((item) => item.type === activeType.value),
)

function previewNodeColor(type: string) {
  if (type === '算法') return graphPalette.softBlue
  if (type === '模型') return graphPalette.softPurple
  if (type === '应用') return graphPalette.neuralSoft
  if (type === '章节') return graphPalette.mutedNode
  return graphPalette.softGreen
}

const miniGraph = computed<GraphResponse>(() => {
  const seedIds = new Set(visibleResults.value.map((item) => `node-${item.node_id}`))
  if (!seedIds.size) return { nodes: [], edges: [] }
  const selectedIds = new Set(seedIds)
  for (const edge of graph.value.edges) {
    if (seedIds.has(edge.source) || seedIds.has(edge.target)) {
      selectedIds.add(edge.source)
      selectedIds.add(edge.target)
    }
    if (selectedIds.size >= graphDesign.searchPreviewMaxNodes) break
  }
  const selectedNodes = graph.value.nodes
    .filter((node) => selectedIds.has(node.id))
    .sort((left, right) => Number(seedIds.has(right.id)) - Number(seedIds.has(left.id)))
    .slice(0, graphDesign.searchPreviewMaxNodes)
  const nodes: SearchPreviewNode[] = selectedNodes.map((node, index) => {
    const position = graphDesign.searchPreviewPositions[index]
    const central = seedIds.has(node.id)
    return {
      ...node,
      x: position[0],
      y: position[1],
      color: central ? graphPalette.central : previewNodeColor(node.type),
      size: [...(central ? graphDesign.searchPreviewPrimarySize : graphDesign.searchPreviewRelatedSize)],
      central,
    }
  })
  const finalIds = new Set(nodes.map((node) => node.id))
  const edges = graph.value.edges
    .filter((edge) =>
      finalIds.has(edge.source)
      && finalIds.has(edge.target)
      && (seedIds.has(edge.source) || seedIds.has(edge.target)))
    .slice(0, graphDesign.searchPreviewMaxEdges)
  return { nodes, edges }
})

async function ensureContext() {
  if (!courseStore.courses.length) await courseStore.loadCourses()
  if (currentCourse.value) graph.value = await graphApi.graph(currentCourse.value.id)
}

async function search() {
  const keyword = query.value.trim()
  searched.value = true
  results.value = []
  activeType.value = '全部'
  error.value = ''
  if (!keyword) return
  loading.value = true
  try {
    await ensureContext()
    if (currentCourse.value) {
      results.value = await graphApi.search(currentCourse.value.id, keyword)
      await router.replace({ path: '/search', query: { q: keyword } })
    }
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

function openGraph() {
  router.push(currentCourse.value ? `/courses/${currentCourse.value.id}/graph` : '/courses')
}

function openNode(nodeId: number) {
  router.push(`/nodes/${nodeId}`)
}

onMounted(async () => {
  await ensureContext()
  await search()
})
</script>

<template>
  <AppLayout hide-top-search>
    <MotionPage>
      <PageContainer class="search-page-container">
        <header class="search-page-hero">
          <div class="search-page-heading">
            <span class="search-eyebrow"><AppIcon name="sparkles" :size="15" />知识发现</span>
            <h1>智能搜索</h1>
            <p>从课程正式知识图谱中定位知识点，并查看它在知识网络中的上下文。</p>
          </div>
          <div v-if="currentCourse" class="search-course-context">
            <span><AppIcon name="course" :size="18" /></span>
            <div><small>当前检索范围</small><strong>{{ currentCourse.name }}</strong></div>
          </div>
        </header>

        <form class="search-command" role="search" @submit.prevent="search">
          <AppIcon name="search" :size="22" />
          <input v-model="query" aria-label="搜索内容" placeholder="输入知识点名称、章节或关键词" />
          <AppButton type="submit" :loading="loading">搜索</AppButton>
        </form>

        <ErrorState v-if="error" class="mt-5" :message="error" />
        <LoadingState v-if="loading" label="正在检索知识图谱" />
        <EmptyState
          v-else-if="!currentCourse"
          class="search-empty-state"
          title="暂无可搜索课程"
          description="创建课程并写入正式知识图谱后即可搜索。"
        />
        <EmptyState
          v-else-if="searched && !results.length"
          class="search-empty-state"
          title="没有匹配的知识点"
          description="尝试更换关键词，或搜索知识点所属章节。"
        />

        <template v-else-if="searched">
          <nav class="search-tabs" aria-label="搜索结果类型">
            <AppTab
              v-for="item in typeTabs"
              :key="item.label"
              :active="activeType === item.label"
              @click="activeType = item.label"
            >
              {{ item.label }}（{{ item.count }}）
            </AppTab>
          </nav>

          <div class="search-workspace">
            <section class="search-results-panel">
              <div class="search-panel-header">
                <div><span class="section-eyebrow">检索结果</span><h2>{{ query.trim() }}</h2></div>
                <small>{{ visibleResults.length }} 个知识点</small>
              </div>
              <div class="search-result-list">
                <AppCardLink
                  v-for="item in visibleResults"
                  :key="item.node_id"
                  class="search-result-row"
                  :to="`/nodes/${item.node_id}`"
                  :label="`查看知识点：${item.name}`"
                >
                  <article class="search-result-content">
                    <div class="search-result-heading">
                      <div>
                        <small>{{ item.chapter || currentCourse.name }}</small>
                        <h3>{{ item.name }}</h3>
                      </div>
                      <StatusBadge :value="item.relation_type || item.type" :tone="item.relation_type ? 'success' : 'info'" />
                    </div>
                    <p>{{ nodeMap.get(item.node_id)?.description || '查看该知识点的详细说明、关联关系和学习资源。' }}</p>
                    <span class="search-result-open">打开知识点 <AppIcon name="next" :size="14" /></span>
                  </article>
                </AppCardLink>
              </div>
            </section>

            <aside class="search-graph-panel">
              <div class="search-panel-header">
                <div><span class="section-eyebrow">关系上下文</span><h2>图谱预览</h2></div>
                <small>{{ miniGraph.nodes.length }} 个相关节点</small>
              </div>
              <KnowledgeGraph
                v-if="miniGraph.nodes.length"
                :nodes="miniGraph.nodes"
                :edges="miniGraph.edges"
                :highlighted-node-ids="visibleResults.map((item) => item.node_id)"
                layout-mode="preset"
                appearance="soft"
                class="search-mini-graph"
                @node-click="openNode"
              />
              <EmptyState v-else title="暂无关系上下文" />
              <div class="search-graph-footer">
                <AppButton icon="graph" variant="primary-outline" @click="openGraph">查看完整图谱</AppButton>
              </div>
            </aside>
          </div>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
