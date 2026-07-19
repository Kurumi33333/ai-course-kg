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
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import SolarIcon from '../components/primitives/SolarIcon.vue'
import { graphDesign, graphPalette, uiConfig } from '../design/tokens'
import { useCourseStore } from '../stores/course.store'
import type { GraphResponse, KnowledgeNode, SearchResult } from '../types'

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

const legendItems = [
  { label: '概念', color: graphPalette.concept },
  { label: '算法', color: graphPalette.algorithm },
  { label: '模型', color: graphPalette.model },
  { label: '应用', color: graphPalette.application },
  { label: '章节', color: graphPalette.chapter },
]
const graphStats = computed(() => ({
  nodes: graph.value.nodes.length,
  relations: graph.value.edges.length,
  density: graph.value.nodes.length ? `${Math.round((graph.value.edges.length / graph.value.nodes.length) * 100)}%` : '0%',
}))
const courseLabel = computed(() => courseStore.currentCourse?.name || '课程知识图谱')

async function load() {
  loading.value = true
  error.value = ''
  selectedNode.value = null
  highlighted.value = []
  results.value = []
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
  error.value = ''
  try {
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
            <EmptyState v-if="!graph.nodes.length" title="暂无正式图谱" description="候选知识点和关系需要 Review 确认后才会进入正式图谱。" />
            <template v-else>
              <div class="absolute left-6 top-6 z-10 flex items-center gap-2 rounded-full border border-[var(--kg-border)] bg-white/90 px-3 py-2 text-xs font-bold text-slate-600 shadow-[var(--kg-shadow-card)]">
                <span class="h-2 w-2 rounded-full bg-[var(--kg-success)]" />
                正式图谱
              </div>
              <KnowledgeGraph
                ref="graphRef"
                :nodes="graph.nodes"
                :edges="graph.edges"
                :highlighted-node-ids="highlighted"
                :layout-mode="'force'"
                :style="{ minHeight: `${graphDesign.canvasMinHeight}px` }"
                @node-click="openNode"
              />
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
            </template>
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
