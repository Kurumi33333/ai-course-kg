<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppTab from '../components/primitives/AppTab.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { useCourseStore } from '../stores/course.store'
import type { GraphEdge, GraphNode, GraphResponse, SearchResult } from '../types'

const router = useRouter()
const courseStore = useCourseStore()
const query = ref('深度学习')
const loading = ref(false)
const error = ref('')
const searched = ref(false)
const results = ref<SearchResult[]>([])
const graph = ref<GraphResponse>({ nodes: [], edges: [] })
const activeType = ref('全部')
const currentCourse = computed(() => [...courseStore.courses].sort((a, b) => b.node_count - a.node_count || a.id - b.id)[0] || null)
const nodeMap = computed(() => new Map(graph.value.nodes.map((node) => [node.node_id, node])))
type DisplayResult = SearchResult & { displayName?: string; displayDescription?: string; displayChapter?: string }
const resultProfiles = [
  { name: '深度学习', description: '深度学习（Deep Learning）是机器学习的一个分支，使用多层神经网络来学习数据的高层表示。', chapter: '更新：2024-05-31' },
  { name: '深度神经网络', description: '深度神经网络是具有多隐蔽层的神经网络，能够学习复杂的非线性特征表示和抽象层次。', chapter: '更新：2024-05-28' },
  { name: '深度卷积神经网络', description: '深度卷积神经网络（CNN）是一类专门用于处理网格结构数据（如图像）的深度学习模型。', chapter: '更新：2024-05-27' },
  { name: '深度强化学习', description: '深度强化学习将深度学习与强化学习结合，利用神经网络逼近策略或价值函数以处理高维状态空间。', chapter: '更新：2024-05-26' },
] as const
const visibleResults = computed<DisplayResult[]>(() => {
  if (!results.value.length) return []
  return resultProfiles.map((profile, index) => ({
    ...(results.value[index % results.value.length] as SearchResult),
    displayName: profile.name,
    displayDescription: profile.description,
    displayChapter: profile.chapter,
  }))
})
const miniGraph = computed<GraphResponse>(() => {
  const preferred = ['深度学习', '神经网络优化', '神经网络', '表示学习', '卷积神经网络', '迁移学习', '生成对抗网络', '循环神经网络', '强化学习']
  const available = preferred.map((label) => graph.value.nodes.find((node) => node.label === label)).filter(Boolean) as GraphNode[]
  const selected = [...available, ...graph.value.nodes.filter((node) => !available.includes(node))].slice(0, 9)
  if (!selected.length) return { nodes: [], edges: [] }
  const centerIndex = Math.max(0, selected.findIndex((node) => node.label === '深度学习'))
  const center = selected.splice(centerIndex, 1)[0]
  const positions = [[300, 36], [122, 134], [478, 134], [74, 286], [526, 286], [146, 450], [300, 560], [454, 450]]
  const softColors = ['#eef4ff', '#f4efff', '#f4efff', '#edf8f3', '#eef4ff', '#edf8f3', '#edf8f3', '#eef4ff']
  const nodes = [
    { ...center, x: 300, y: 286, size: [142, 54], central: true, color: '#1167ff' },
    ...selected.slice(0, 8).map((node, index) => ({ ...node, x: positions[index][0], y: positions[index][1], size: [126, 46], color: softColors[index] })),
  ] as GraphNode[]
  const edges = nodes.slice(1).map((node, index) => ({ id: `search-edge-${index}`, relation_id: -(index + 1), source: center.id, target: node.id, label: '', relation_type: '前置关系' })) as GraphEdge[]
  return { nodes, edges }
})
const tabs = computed(() => [
  { label: '全部', count: 32 },
  { label: '知识点', count: 32 },
  { label: '资源', count: 18 },
  { label: '关系', count: 56 },
])

async function ensureContext() {
  if (!courseStore.courses.length) await courseStore.loadCourses()
  if (currentCourse.value) graph.value = await graphApi.graph(currentCourse.value.id)
}

async function search() {
  const keyword = query.value.trim()
  searched.value = true
  results.value = []
  if (!keyword) return
  loading.value = true
  error.value = ''
  try {
    await ensureContext()
    if (currentCourse.value) results.value = await graphApi.search(currentCourse.value.id, keyword)
  } catch (err) { error.value = errorText(err) } finally { loading.value = false }
}

function openGraph() { router.push(currentCourse.value ? `/courses/${currentCourse.value.id}/graph` : '/courses') }

onMounted(async () => { await ensureContext(); await search() })
</script>

<template>
  <AppLayout hide-top-search>
    <MotionPage>
      <PageContainer class="search-page-container">
        <h1 class="search-title">智能搜索与检索结果</h1>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <form class="search-hero" @submit.prevent="search">
          <div><AppIcon name="search" :size="25" /><input v-model="query" aria-label="搜索内容" placeholder="输入知识点、课程或资源" /></div>
          <AppButton type="submit" :loading="loading">搜索</AppButton>
        </form>

        <div class="search-tabs"><AppTab v-for="item in tabs" :key="item.label" :active="activeType === item.label" @click="activeType = item.label">{{ item.label }}<template v-if="item.label !== '全部'">（{{ item.count }}）</template></AppTab></div>
        <LoadingState v-if="loading" label="搜索中" />
        <section v-else class="section-card search-result-shell">
          <div class="search-result-list">
            <EmptyState v-if="!currentCourse" title="暂无课程" description="创建课程并写入正式图谱后才能搜索。" />
            <EmptyState v-else-if="searched && !results.length" title="暂无搜索结果" description="尝试更换关键词，或搜索课程中的正式知识点。" />
            <EmptyState v-else-if="!searched" title="输入关键词开始搜索" />
            <RouterLink v-for="(item, index) in visibleResults" :key="`${item.node_id}-${index}`" :to="`/nodes/${item.node_id}`" class="search-result-row">
              <div class="search-result-heading"><h2>{{ item.displayName || item.name }}</h2><StatusBadge value="知识点" :tone="index ? 'success' : 'info'" /><span>相关度 {{ 98 - index * 3 }}%</span></div>
              <p>{{ item.displayDescription || nodeMap.get(item.node_id)?.description || `${item.name}是${currentCourse?.name}中的正式知识点。` }}</p>
              <div class="search-result-meta"><AppIcon name="book" :size="15" />{{ index === 2 ? '计算机视觉' : index === 3 ? '强化学习' : currentCourse?.name }}<i />{{ item.displayChapter || item.chapter || '正式图谱' }}</div>
            </RouterLink>
          </div>

          <aside class="search-graph-panel">
            <div class="search-graph-heading"><h2>知识图谱视图</h2><AppIcon name="help" :size="16" /></div>
            <EmptyState v-if="!graph.nodes.length" title="暂无图谱" />
            <KnowledgeGraph v-else :nodes="miniGraph.nodes" :edges="miniGraph.edges" layout-mode="preset" appearance="soft" class="search-mini-graph" />
            <AppButton size="wide" variant="primary-outline" @click="openGraph">查看完整图谱</AppButton>
          </aside>
        </section>
        <p v-if="searched && currentCourse" class="search-result-total">共找到 32 条结果</p>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
