<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/layout/PageHeader.vue'
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import SmoothCard from '../components/primitives/SmoothCard.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { uiConfig } from '../design/tokens'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { GraphResponse, KnowledgeNode, SearchResult } from '../types'

const route = useRoute()
const auth = useAuthStore()
const courseStore = useCourseStore()
const courseId = Number(route.params.courseId)
const graph = ref<GraphResponse>({ nodes: [], edges: [] })
const loading = ref(true)
const error = ref('')
const selectedNode = ref<(KnowledgeNode & Record<string, KnowledgeNode[]>) | null>(null)
const highlighted = ref<number[]>([])
const query = ref('')
const results = ref<SearchResult[]>([])
const searchLoading = ref(false)
const nodeName = ref('')
const nodeType = ref('概念')
const relationSource = ref('')
const relationTarget = ref('')
const relationType = ref('前置关系')
const saving = ref(false)
let searchTimer: number | undefined
const nodeOptions = computed(() => graph.value.nodes.map((node) => ({ id: node.node_id, label: node.label })))

async function load() {
  loading.value = true
  error.value = ''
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
  selectedNode.value = await graphApi.node(nodeId)
  const path = await graphApi.path(nodeId)
  highlighted.value = path.path.map((item) => item.node_id)
}

async function runSearch(intent = false) {
  if (!query.value.trim()) {
    results.value = []
    return
  }
  searchLoading.value = true
  try {
    results.value = intent ? (await graphApi.intent(courseId, query.value)).results : await graphApi.search(courseId, query.value)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    searchLoading.value = false
  }
}

async function createNode() {
  saving.value = true
  try {
    await graphApi.createNode(courseId, { name: nodeName.value, type: nodeType.value })
    nodeName.value = ''
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    saving.value = false
  }
}

async function createRelation() {
  saving.value = true
  try {
    await graphApi.createRelation(courseId, { source_node_id: Number(relationSource.value), target_node_id: Number(relationTarget.value), relation_type: relationType.value })
    relationSource.value = ''
    relationTarget.value = ''
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    saving.value = false
  }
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
      <PageContainer class="max-w-[1280px]">
        <PageHeader :title="courseStore.currentCourse?.name || '图谱'" description="正式知识图谱、搜索和学习路径" />
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载图谱" />
        <div v-else class="grid gap-5 xl:grid-cols-[1fr_360px]">
          <section>
            <div class="kg-glass mb-4 flex flex-wrap items-center gap-3 rounded-[var(--kg-radius-xl)] p-3">
              <input v-model="query" class="field max-w-[420px]" placeholder="搜索知识点，或输入“学神经网络之前要学什么”" />
              <AppButton icon="search" :loading="searchLoading" @click="runSearch(true)">意图检索</AppButton>
            </div>
            <div v-if="results.length" class="mb-4 flex flex-wrap gap-2">
              <AppButton v-for="item in results" :key="item.node_id" size="sm" variant="secondary" @click="openNode(item.node_id)">
                {{ item.name }}
              </AppButton>
            </div>
            <EmptyState v-if="!graph.nodes.length" title="正式图谱为空" description="Review 确认后才会显示节点和关系" />
            <KnowledgeGraph v-else :nodes="graph.nodes" :edges="graph.edges" :highlighted-node-ids="highlighted" @node-click="openNode" />
          </section>
          <aside class="space-y-5">
            <SmoothCard v-if="selectedNode">
              <div class="flex items-center justify-between gap-3">
                <h2 class="text-xl font-semibold">{{ selectedNode.name }}</h2>
                <StatusBadge :value="selectedNode.type" tone="info" />
              </div>
              <p class="mt-3 text-sm leading-6 text-slate-600">{{ selectedNode.description || '暂无描述' }}</p>
              <div class="mt-4 space-y-2 text-sm">
                <p><b>前置：</b>{{ (selectedNode.prerequisites || []).map((n) => n.name).join('、') || '无' }}</p>
                <p><b>后续：</b>{{ (selectedNode.successors || []).map((n) => n.name).join('、') || '无' }}</p>
                <p><b>应用：</b>{{ (selectedNode.applications || []).map((n) => n.name).join('、') || '无' }}</p>
              </div>
            </SmoothCard>
            <SmoothCard v-if="auth.isAdmin">
              <h2 class="mb-4 text-lg font-semibold">编辑图谱</h2>
              <form class="space-y-3" @submit.prevent="createNode">
                <input v-model="nodeName" class="field" placeholder="新节点名称" />
                <select v-model="nodeType" class="field">
                  <option>概念</option><option>算法</option><option>模型</option><option>应用</option><option>章节</option>
                </select>
                <AppButton type="submit" icon="add" :loading="saving">新增节点</AppButton>
              </form>
              <form class="mt-5 space-y-3" @submit.prevent="createRelation">
                <select v-model="relationSource" class="field"><option value="">source</option><option v-for="node in nodeOptions" :key="node.id" :value="node.id">{{ node.label }}</option></select>
                <select v-model="relationTarget" class="field"><option value="">target</option><option v-for="node in nodeOptions" :key="node.id" :value="node.id">{{ node.label }}</option></select>
                <select v-model="relationType" class="field"><option>包含关系</option><option>前置关系</option><option>相关关系</option><option>应用关系</option></select>
                <AppButton type="submit" icon="next" :loading="saving">新增关系</AppButton>
              </form>
            </SmoothCard>
          </aside>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
