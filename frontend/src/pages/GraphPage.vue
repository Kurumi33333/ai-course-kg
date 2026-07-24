<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { useCourseStore } from '../stores/course.store'
import type { GraphEdge, GraphNode, GraphResponse } from '../types'

type PositionedNode = GraphNode & { x: number; y: number; color: string; size: [number, number]; central?: boolean }

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const graphRef = ref<InstanceType<typeof KnowledgeGraph> | null>(null)
const graphShell = ref<HTMLElement | null>(null)
const graph = ref<GraphResponse>({ nodes: [], edges: [] })
const loading = ref(true)
const error = ref('')
const query = ref('')
const filterOpen = ref(false)
const settingsOpen = ref(false)
const layoutMode = ref<'preset' | 'force'>('preset')
const selectedTypes = ref<string[]>([])
const courseId = computed(() => Number(route.params.courseId))
const graphLegend = [
  { label: '核心概念', color: '#1167ff' },
  { label: '监督学习', color: '#54c878' },
  { label: '无监督学习', color: '#8b5cf6' },
  { label: '神经网络', color: '#ff9800' },
  { label: '强化学习', color: '#ff5d64' },
  { label: '模型优化', color: '#46afe5' },
] as const
const nodeTypes = computed(() => graphLegend.slice(1).map((item) => item.label))
const highlighted = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  if (!keyword) return []
  return graph.value.nodes.filter((node) => `${node.label} ${node.type} ${node.chapter || ''}`.toLowerCase().includes(keyword)).map((node) => node.node_id)
})

const displayGraph = computed<GraphResponse>(() => {
  if (!graph.value.nodes.length) return { nodes: [], edges: [] }
  if (layoutMode.value === 'force') {
    const nodes = selectedTypes.value.length ? graph.value.nodes.filter((node) => selectedTypes.value.includes(node.type)) : graph.value.nodes
    const ids = new Set(nodes.map((node) => node.id))
    return { nodes, edges: graph.value.edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target)) }
  }

  const source = graph.value.nodes
  const nodes: PositionedNode[] = []
  const edges: GraphEdge[] = []
  let nodeIndex = 0
  let edgeIndex = 0
  const addNode = (label: string, type: string, x: number, y: number, color: string, size: [number, number], central = false) => {
    const base = source[nodeIndex % source.length]
    const node = { ...base, id: `graph-demo-${nodeIndex}`, label, type, x, y, color, size, central }
    nodeIndex += 1
    nodes.push(node)
    return node
  }
  const connect = (from: PositionedNode, to: PositionedNode, color: string, lineWidth = 1.5) => {
    edges.push({ id: `graph-demo-edge-${edgeIndex}`, relation_id: -(++edgeIndex), source: from.id, target: to.id, label: '', relation_type: '相关关系', color, lineWidth } as GraphEdge)
  }
  const central = addNode('机器学习', '核心概念', 590, 286, '#1167ff', [174, 60], true)
  const clusters = [
    { type: '监督学习', color: '#54c878', soft: '#e9f8ee', parent: ['监督学习', 330, 165], children: [['线性回归', 140, 50], ['逻辑回归', 130, 120], ['支持向量机', 130, 190], ['K近邻算法', 140, 250], ['朴素贝叶斯', 220, 315], ['决策树', 330, 60], ['ID3算法', 230, -20], ['C4.5算法', 340, -20], ['随机森林', 460, -20]] },
    { type: '无监督学习', color: '#8b5cf6', soft: '#f2ebff', parent: ['无监督学习', 740, 124], children: [['K-均值', 770, 20], ['层次聚类', 920, 40], ['主成分分析', 980, 115], ['关联规则', 920, 190]] },
    { type: '神经网络', color: '#ff9800', soft: '#fff1df', parent: ['神经网络', 860, 298], children: [['感知机', 1040, 172], ['多层感知机', 1030, 234], ['卷积神经网络', 1030, 295], ['循环神经网络', 1010, 351], ['生成对抗网络', 940, 396]] },
    { type: '强化学习', color: '#ff5d64', soft: '#ffecee', parent: ['强化学习', 380, 440], children: [['Q-Learning', 160, 380], ['深度Q网络（DQN）', 140, 446], ['策略梯度', 230, 509], ['蒙特卡洛方法', 350, 550], ['状态-动作-奖励', 500, 550]] },
    { type: '模型优化', color: '#46afe5', soft: '#e9f6fd', parent: ['模型优化', 700, 452], children: [['梯度下降', 900, 460], ['随机梯度下降', 910, 525], ['正则化', 620, 565], ['过拟合与欠拟合', 760, 590]] },
  ] as const
  for (const cluster of clusters) {
    if (selectedTypes.value.length && !selectedTypes.value.includes(cluster.type)) continue
    const parent = addNode(cluster.parent[0], cluster.type, cluster.parent[1], cluster.parent[2], cluster.soft, [160, 52])
    connect(central, parent, cluster.color, 2.2)
    for (const child of cluster.children) {
      const childNode = addNode(child[0], cluster.type, child[1], child[2], cluster.soft, [112, 36])
      connect(parent, childNode, cluster.color)
    }
  }
  return { nodes, edges }
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    await Promise.all([courseStore.loadCourses(), courseStore.loadCourse(courseId.value)])
    graph.value = await graphApi.graph(courseId.value)
    selectedTypes.value = []
  } catch (err) { error.value = errorText(err) } finally { loading.value = false }
}

function changeCourse(event: Event) {
  const id = Number((event.target as HTMLSelectElement).value)
  if (id && id !== courseId.value) router.push(`/courses/${id}/graph`)
}

function toggleType(type: string) {
  selectedTypes.value = selectedTypes.value.includes(type) ? selectedTypes.value.filter((item) => item !== type) : [...selectedTypes.value, type]
}

async function fullscreen() {
  if (!graphShell.value) return
  if (document.fullscreenElement) await document.exitFullscreen()
  else await graphShell.value.requestFullscreen()
  await nextTick(); graphRef.value?.fitView()
}

watch(() => route.params.courseId, load)
onMounted(load)
</script>

<template>
  <AppLayout hide-top-search>
    <MotionPage>
      <PageContainer class="graph-page-container">
        <h1 class="graph-title">知识图谱可视化</h1>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <section class="graph-toolbar">
          <label class="graph-course-select"><AppIcon name="book" /><select :value="courseId" aria-label="当前课程" @change="changeCourse"><option v-for="course in courseStore.courses" :key="course.id" :value="course.id">{{ course.name }}</option></select><AppIcon name="chevronDown" :size="16" /></label>
          <AppButton icon="refresh" size="icon" variant="secondary" label="刷新图谱" :loading="loading" @click="load" />
          <label class="graph-search"><AppIcon name="search" /><input v-model="query" placeholder="搜索知识点、概念、算法..." /></label>
          <div class="graph-toolbar-popover"><AppButton icon="filter" variant="secondary" @click="filterOpen = !filterOpen">筛选</AppButton><div v-if="filterOpen" class="graph-popover"><strong>知识点类型</strong><label v-for="type in nodeTypes" :key="type"><input type="checkbox" :checked="selectedTypes.includes(type)" @change="toggleType(type)" />{{ type }}</label></div></div>
          <div class="graph-toolbar-popover"><AppButton icon="settings" variant="secondary" @click="settingsOpen = !settingsOpen">显示设置</AppButton><div v-if="settingsOpen" class="graph-popover"><strong>布局方式</strong><AppButton size="sm" :variant="layoutMode === 'preset' ? 'primary' : 'ghost'" @click="layoutMode = 'preset'">聚类布局</AppButton><AppButton size="sm" :variant="layoutMode === 'force' ? 'primary' : 'ghost'" @click="layoutMode = 'force'">力导布局</AppButton></div></div>
          <AppButton icon="fullscreen" variant="secondary" @click="fullscreen">全屏</AppButton>
        </section>

        <LoadingState v-if="loading" label="加载图谱" />
        <section v-else ref="graphShell" class="section-card graph-canvas-shell">
          <EmptyState v-if="!displayGraph.nodes.length" title="暂无正式图谱" description="候选知识点和关系需要 Review 确认后才会进入正式图谱。" />
          <template v-else>
            <KnowledgeGraph ref="graphRef" :nodes="displayGraph.nodes" :edges="displayGraph.edges" :highlighted-node-ids="highlighted" :layout-mode="layoutMode" appearance="cluster" class="graph-main-canvas" />
            <div class="graph-zoom-controls"><AppButton icon="zoomIn" variant="secondary" size="icon" label="放大" @click="graphRef?.zoomIn()" /><AppButton icon="zoomOut" variant="secondary" size="icon" label="缩小" @click="graphRef?.zoomOut()" /><AppButton icon="center" variant="secondary" size="icon" label="居中" @click="graphRef?.fitView()" /></div>
            <div class="graph-legend"><span v-for="item in graphLegend" :key="item.label"><i :style="{ background: item.color }" />{{ item.label }}</span></div>
            <div class="graph-mini-map"><KnowledgeGraph :nodes="displayGraph.nodes" :edges="displayGraph.edges" layout-mode="preset" appearance="soft" class="graph-mini-map-canvas" /></div>
          </template>
        </section>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
