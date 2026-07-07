<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import SolarIcon from '../components/primitives/SolarIcon.vue'
import { graphDesign, graphPalette, uiConfig } from '../design/tokens'
import { useCourseStore } from '../stores/course.store'
import type { GraphEdge, GraphNode, GraphResponse, KnowledgeNode, SearchResult } from '../types'

type VisualGraphNode = GraphNode & {
  x?: number
  y?: number
  color?: string
  size?: [number, number]
  central?: boolean
}
type VisualGraphResponse = { nodes: VisualGraphNode[]; edges: GraphEdge[] }
type NodeDetail = KnowledgeNode & {
  prerequisites?: KnowledgeNode[]
  successors?: KnowledgeNode[]
  applications?: KnowledgeNode[]
}

const route = useRoute()
const courseStore = useCourseStore()
const courseId = Number(route.params.courseId)
const graphRef = ref<InstanceType<typeof KnowledgeGraph> | null>(null)
const graph = ref<GraphResponse>({ nodes: [], edges: [] })
const loading = ref(true)
const error = ref('')
const selectedNode = ref<NodeDetail | null>(null)
const highlighted = ref<number[]>([])
const query = ref('')
const results = ref<SearchResult[]>([])
const searchLoading = ref(false)
let searchTimer: number | undefined

const demoGraph: VisualGraphResponse = {
  nodes: [
    { id: 'demo-center', node_id: -1, label: '机器学习', type: '概念', x: 520, y: 300, color: graphPalette.central, size: [graphDesign.demoCenterNodeWidth, graphDesign.demoCenterNodeHeight], central: true },
    { id: 'demo-supervised', node_id: -2, label: '监督学习', type: '概念', x: 320, y: 150, color: graphPalette.concept },
    { id: 'demo-unsupervised', node_id: -3, label: '无监督学习', type: '概念', x: 310, y: 430, color: graphPalette.concept },
    { id: 'demo-neural', node_id: -4, label: '神经网络', type: '模型', x: 725, y: 150, color: graphPalette.model },
    { id: 'demo-rl', node_id: -5, label: '强化学习', type: '算法', x: 735, y: 430, color: graphPalette.algorithm },
    { id: 'demo-opt', node_id: -6, label: '模型优化', type: '算法', x: 520, y: 510, color: graphPalette.application },
    { id: 'demo-linear', node_id: -7, label: '线性回归', type: '算法', x: 145, y: 120, color: graphPalette.algorithm },
    { id: 'demo-tree', node_id: -8, label: '决策树', type: '算法', x: 155, y: 205, color: graphPalette.algorithm },
    { id: 'demo-cluster', node_id: -9, label: '聚类', type: '算法', x: 145, y: 390, color: graphPalette.algorithm },
    { id: 'demo-dim', node_id: -10, label: '降维', type: '算法', x: 155, y: 480, color: graphPalette.algorithm },
    { id: 'demo-cnn', node_id: -11, label: 'CNN', type: '模型', x: 895, y: 105, color: graphPalette.model },
    { id: 'demo-rnn', node_id: -12, label: 'RNN', type: '模型', x: 900, y: 195, color: graphPalette.model },
    { id: 'demo-q', node_id: -13, label: 'Q-Learning', type: '算法', x: 920, y: 395, color: graphPalette.algorithm },
    { id: 'demo-policy', node_id: -14, label: '策略梯度', type: '算法', x: 910, y: 485, color: graphPalette.algorithm },
    { id: 'demo-gd', node_id: -15, label: '梯度下降', type: '算法', x: 390, y: 585, color: graphPalette.application },
    { id: 'demo-reg', node_id: -16, label: '正则化', type: '概念', x: 650, y: 585, color: graphPalette.application },
  ],
  edges: [
    { id: 'demo-e1', relation_id: -1, source: 'demo-center', target: 'demo-supervised', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e2', relation_id: -2, source: 'demo-center', target: 'demo-unsupervised', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e3', relation_id: -3, source: 'demo-center', target: 'demo-neural', label: '相关关系', relation_type: '相关关系' },
    { id: 'demo-e4', relation_id: -4, source: 'demo-center', target: 'demo-rl', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e5', relation_id: -5, source: 'demo-center', target: 'demo-opt', label: '应用关系', relation_type: '应用关系' },
    { id: 'demo-e6', relation_id: -6, source: 'demo-supervised', target: 'demo-linear', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e7', relation_id: -7, source: 'demo-supervised', target: 'demo-tree', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e8', relation_id: -8, source: 'demo-unsupervised', target: 'demo-cluster', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e9', relation_id: -9, source: 'demo-unsupervised', target: 'demo-dim', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e10', relation_id: -10, source: 'demo-neural', target: 'demo-cnn', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e11', relation_id: -11, source: 'demo-neural', target: 'demo-rnn', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e12', relation_id: -12, source: 'demo-rl', target: 'demo-q', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e13', relation_id: -13, source: 'demo-rl', target: 'demo-policy', label: '包含关系', relation_type: '包含关系' },
    { id: 'demo-e14', relation_id: -14, source: 'demo-opt', target: 'demo-gd', label: '前置关系', relation_type: '前置关系' },
    { id: 'demo-e15', relation_id: -15, source: 'demo-opt', target: 'demo-reg', label: '应用关系', relation_type: '应用关系' },
  ],
}

const legendItems = [
  { label: '概念', color: graphPalette.concept },
  { label: '算法', color: graphPalette.algorithm },
  { label: '模型', color: graphPalette.model },
  { label: '应用', color: graphPalette.application },
  { label: '章节', color: graphPalette.chapter },
]

const usingDemoGraph = computed(() => graph.value.nodes.length === 0)
const displayGraph = computed<VisualGraphResponse>(() => (usingDemoGraph.value ? demoGraph : graph.value))
const graphMode = computed(() => (usingDemoGraph.value ? 'preset' : 'force'))
const graphStats = computed(() => ({
  nodes: displayGraph.value.nodes.length,
  relations: displayGraph.value.edges.length,
  density: displayGraph.value.nodes.length ? `${Math.round((displayGraph.value.edges.length / displayGraph.value.nodes.length) * 100)}%` : '0%',
}))
const courseLabel = computed(() => courseStore.currentCourse?.name || '课程知识图谱')

async function load() {
  loading.value = true
  error.value = ''
  selectedNode.value = null
  highlighted.value = []
  try {
    await courseStore.loadCourse(courseId)
    graph.value = await graphApi.graph(courseId)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function openNode(nodeId: number) {
  const demoNode = demoGraph.nodes.find((node) => node.node_id === nodeId)
  if (demoNode) {
    selectedNode.value = {
      id: demoNode.node_id,
      course_id: courseId,
      name: demoNode.label,
      type: demoNode.type,
      description: `${demoNode.label} 是当前课程图谱中的核心知识点。正式数据确认后会替换为课程真实节点详情。`,
      created_by_ai: false,
      prerequisites: [],
      successors: [],
      applications: [],
    }
    highlighted.value = [nodeId]
    return
  }
  try {
    selectedNode.value = await graphApi.node(nodeId)
    const path = await graphApi.path(nodeId)
    highlighted.value = path.path.map((item) => item.node_id)
  } catch (err) {
    error.value = errorText(err)
  }
}

async function runSearch(intent = false) {
  const keyword = query.value.trim()
  if (!keyword) {
    results.value = []
    highlighted.value = []
    return
  }
  searchLoading.value = true
  try {
    if (usingDemoGraph.value) {
      const matches = demoGraph.nodes.filter((node) => node.label.toLowerCase().includes(keyword.toLowerCase()))
      results.value = matches.map((node) => ({ node_id: node.node_id, name: node.label, type: node.type }))
      highlighted.value = matches.map((node) => node.node_id)
      return
    }
    results.value = intent ? (await graphApi.intent(courseId, keyword)).results : await graphApi.search(courseId, keyword)
    highlighted.value = results.value.map((item) => item.node_id)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    searchLoading.value = false
  }
}

function zoomIn() {
  graphRef.value?.zoomIn()
}

function zoomOut() {
  graphRef.value?.zoomOut()
}

function fitView() {
  graphRef.value?.fitView()
}

watch(query, () => {
  window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(() => runSearch(false), uiConfig.searchDebounceMs)
})

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="max-w-[1440px]">
        <div class="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p class="text-sm font-semibold text-[var(--kg-primary)]">Knowledge Graph</p>
            <h1 class="mt-1 text-3xl font-black text-slate-950">知识图谱可视化</h1>
            <p class="mt-2 text-sm text-[var(--kg-muted-foreground)]">{{ courseLabel }} · 正式图谱、搜索定位、学习路径高亮</p>
          </div>
          <div class="grid grid-cols-3 gap-3">
            <div class="section-card min-w-[112px] px-4 py-3">
              <p class="text-xs text-[var(--kg-muted-foreground)]">知识点</p>
              <p class="mt-1 text-2xl font-black">{{ graphStats.nodes }}</p>
            </div>
            <div class="section-card min-w-[112px] px-4 py-3">
              <p class="text-xs text-[var(--kg-muted-foreground)]">关系</p>
              <p class="mt-1 text-2xl font-black">{{ graphStats.relations }}</p>
            </div>
            <div class="section-card min-w-[112px] px-4 py-3">
              <p class="text-xs text-[var(--kg-muted-foreground)]">密度</p>
              <p class="mt-1 text-2xl font-black">{{ graphStats.density }}</p>
            </div>
          </div>
        </div>

        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载图谱" />
        <div v-else class="space-y-4">
          <section class="section-card p-4">
            <div class="flex flex-wrap items-center gap-3">
              <select class="field max-w-[240px]" :value="courseLabel" aria-label="当前课程">
                <option>{{ courseLabel }}</option>
              </select>
              <div class="relative min-w-[260px] flex-1">
                <SolarIcon class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--kg-muted-foreground)]" name="search" />
                <input v-model="query" class="field pl-11" placeholder="搜索知识点，或输入“学神经网络之前要学什么”" />
              </div>
              <AppButton icon="search" :loading="searchLoading" @click="runSearch(true)">意图检索</AppButton>
              <AppButton icon="filter" variant="secondary" disabled>筛选</AppButton>
              <AppButton icon="settings" variant="secondary" disabled>显示设置</AppButton>
              <AppButton icon="refresh" variant="secondary" :loading="loading" @click="load">刷新</AppButton>
            </div>
          </section>

          <section class="section-card relative overflow-hidden p-4">
            <div class="absolute left-6 top-6 z-10 flex items-center gap-2 rounded-full border border-[var(--kg-border)] bg-white/90 px-3 py-2 text-xs font-bold text-slate-600 shadow-[var(--kg-shadow-card)]">
              <span class="h-2 w-2 rounded-full bg-[var(--kg-success)]" />
              {{ usingDemoGraph ? '示例图谱' : '正式图谱' }}
            </div>
            <KnowledgeGraph
              ref="graphRef"
              :nodes="displayGraph.nodes"
              :edges="displayGraph.edges"
              :highlighted-node-ids="highlighted"
              :layout-mode="graphMode"
              :style="{ minHeight: `${graphDesign.canvasMinHeight}px` }"
              @node-click="openNode"
            />
            <div class="absolute bottom-6 left-6 hidden w-40 rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)] bg-white/90 p-3 shadow-[var(--kg-shadow-card)] md:block">
              <p class="mb-2 text-xs font-bold text-slate-500">Mini Map</p>
              <div class="grid grid-cols-4 gap-1">
                <span v-for="item in legendItems" :key="item.label" class="h-5 rounded-md" :style="{ background: item.color }" />
                <span class="h-5 rounded-md bg-slate-200" />
                <span class="h-5 rounded-md bg-slate-100" />
                <span class="h-5 rounded-md bg-blue-100" />
              </div>
            </div>
            <div class="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-full border border-[var(--kg-border)] bg-white/90 px-5 py-3 shadow-[var(--kg-shadow-card)]">
              <span v-for="item in legendItems" :key="item.label" class="flex items-center gap-2 text-xs font-bold text-slate-600">
                <span class="h-2.5 w-2.5 rounded-full" :style="{ background: item.color }" />
                {{ item.label }}
              </span>
            </div>
            <div class="absolute right-6 top-1/2 z-10 grid -translate-y-1/2 gap-2">
              <AppButton icon="zoomIn" variant="secondary" size="icon" @click="zoomIn" />
              <AppButton icon="zoomOut" variant="secondary" size="icon" @click="zoomOut" />
              <AppButton icon="center" variant="secondary" size="icon" @click="fitView" />
              <AppButton icon="fullscreen" variant="secondary" size="icon" disabled />
            </div>
          </section>

          <section v-if="results.length" class="section-card p-4">
            <div class="mb-3 flex items-center justify-between gap-3">
              <h2 class="text-base font-black">搜索结果</h2>
              <span class="text-sm text-[var(--kg-muted-foreground)]">{{ results.length }} 个匹配</span>
            </div>
            <div class="flex flex-wrap gap-2">
              <AppButton v-for="item in results" :key="item.node_id" size="sm" variant="secondary" @click="openNode(item.node_id)">
                {{ item.name }}
              </AppButton>
            </div>
          </section>

          <section v-if="selectedNode" class="section-card p-5">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="text-xl font-black">{{ selectedNode.name }}</h2>
                <p class="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{{ selectedNode.description || '暂无描述' }}</p>
              </div>
              <StatusBadge :value="selectedNode.type" tone="info" />
            </div>
            <div class="mt-4 grid gap-3 md:grid-cols-3">
              <div class="rounded-[var(--kg-radius-lg)] bg-slate-50 p-4 text-sm">
                <p class="mb-2 font-bold">前置知识</p>
                <p class="text-slate-600">{{ (selectedNode.prerequisites || []).map((node) => node.name).join('、') || '暂无' }}</p>
              </div>
              <div class="rounded-[var(--kg-radius-lg)] bg-slate-50 p-4 text-sm">
                <p class="mb-2 font-bold">后续知识</p>
                <p class="text-slate-600">{{ (selectedNode.successors || []).map((node) => node.name).join('、') || '暂无' }}</p>
              </div>
              <div class="rounded-[var(--kg-radius-lg)] bg-slate-50 p-4 text-sm">
                <p class="mb-2 font-bold">应用方向</p>
                <p class="text-slate-600">{{ (selectedNode.applications || []).map((node) => node.name).join('、') || '暂无' }}</p>
              </div>
            </div>
          </section>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
