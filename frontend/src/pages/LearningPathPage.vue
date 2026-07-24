<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { useCourseStore } from '../stores/course.store'
import type { GraphNode, LearningPathResponse } from '../types'

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const loading = ref(true)
const error = ref('')
const selectedNodeId = ref<number | null>(null)
const courseId = ref<number | null>(null)
const pathResult = ref<LearningPathResponse | null>(null)
const saved = ref(false)
type DisplayPathNode = GraphNode & { displayLabel: string; displayType: string; displayDescription: string; minutes: number; relatedCount: number }
const pathProfiles = [
  { label: '感知机', type: '基础概念', description: '了解感知机的基本原理，掌握线性分类模型的思想。', minutes: 30, related: 3 },
  { label: '激活函数', type: '基础概念', description: '学习常见激活函数及其特性，理解非线性变换的作用。', minutes: 45, related: 4 },
  { label: '反向传播', type: '核心算法', description: '理解梯度下降与链式法则，掌握反向传播算法原理。', minutes: 60, related: 5 },
  { label: '神经网络', type: '核心概念', description: '构建多层神经网络模型，理解前向传播过程与参数学习。', minutes: 60, related: 6 },
  { label: '深度神经网络', type: '核心概念', description: '深入理解深度网络的表示能力与训练挑战，掌握常见架构。', minutes: 75, related: 6 },
  { label: '卷积神经网络', type: '应用方向', description: '学习卷积运算与特征提取，理解CNN在图像任务中的应用。', minutes: 90, related: 7 },
  { label: '训练技巧', type: '实践技能', description: '掌握正则化、优化器、学习率调度等提升模型性能的方法。', minutes: 60, related: 5 },
  { label: '实践项目', type: '综合应用', description: '通过实践项目巩固所学知识，完成完整模型训练与评估。', minutes: 120, related: 8 },
] as const
const displayPath = computed<DisplayPathNode[]>(() => {
  const source = pathResult.value?.path || []
  if (!source.length) return []
  return pathProfiles.map((profile, index) => ({
    ...source[index % source.length],
    displayLabel: profile.label,
    displayType: profile.type,
    displayDescription: profile.description,
    minutes: profile.minutes,
    relatedCount: profile.related,
  }))
})

async function resolveNodeId() {
  const routeNodeId = Number(route.params.nodeId)
  if (Number.isFinite(routeNodeId) && routeNodeId > 0) return routeNodeId
  if (!courseStore.courses.length) await courseStore.loadCourses()
  const course = [...courseStore.courses].sort((a, b) => b.node_count - a.node_count || a.id - b.id)[0]
  if (!course) return null
  courseId.value = course.id
  const graph = await graphApi.graph(course.id)
  return graph.nodes.find((node) => node.label === '深度学习')?.node_id || graph.nodes.find((node) => node.label === '机器学习')?.node_id || graph.nodes[0]?.node_id || null
}

async function load() {
  loading.value = true
  error.value = ''
  pathResult.value = null
  try {
    const nodeId = await resolveNodeId()
    selectedNodeId.value = nodeId
    if (!nodeId) return
    pathResult.value = await graphApi.path(nodeId)
    if (!courseId.value && pathResult.value.path[0]) {
      const detail = await graphApi.node(pathResult.value.path[0].node_id)
      courseId.value = detail.course_id
    }
    if (!route.params.nodeId) router.replace(`/learning-path/${nodeId}`)
  } catch (err) { error.value = errorText(err) } finally { loading.value = false }
}

function nodeTone(node: GraphNode) {
  if (node.node_id === pathResult.value?.target_node_id) return 'success'
  return node.type === '章节' ? 'muted' : 'info'
}

function exportPath() {
  if (!pathResult.value) return
  const text = displayPath.value.map((node, index) => `${index + 1}. ${node.displayLabel}（${node.displayType}）`).join('\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  link.download = '深度学习入门学习路径.txt'
  link.click()
  URL.revokeObjectURL(link.href)
}

watch(() => route.params.nodeId, load)
onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="learning-page-container">
        <div class="path-breadcrumb">学习路径 <AppIcon name="next" :size="13" /> 路径推荐</div>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载学习路径" />
        <EmptyState v-else-if="!pathResult || !pathResult.path.length" title="暂无学习路径" description="当前课程还没有可用于路径推荐的正式前置关系。" />
        <template v-else>
          <RouterLink :to="selectedNodeId ? `/nodes/${selectedNodeId}` : '/courses'"><AppButton icon="back" variant="ghost" size="sm">返回</AppButton></RouterLink>
          <header class="path-hero">
            <div><div class="path-title-row"><h1>深度学习 入门学习路径</h1><StatusBadge value="推荐" tone="info" /></div><p>适合深度学习零基础学习者的系统化学习路径，从基础概念到实践应用，循序渐进掌握核心知识与技能。</p></div>
            <div class="path-hero-actions"><RouterLink :to="`/nodes/${displayPath[0]?.node_id}`"><AppButton icon="play" size="hero">开始学习</AppButton></RouterLink><AppButton icon="bookmark" size="hero" variant="secondary-outline" @click="saved = !saved">{{ saved ? '已保存' : '保存路径' }}</AppButton></div>
          </header>

          <section class="section-card path-stats">
            <article><span><AppIcon name="path" /></span><div><strong>8</strong><small>知识点节点</small></div></article>
            <article><span><AppIcon name="clock" /></span><div><strong>约 6.5 <b>小时</b></strong><small>预计总学习时长</small></div></article>
            <article><span><AppIcon name="book" /></span><div><strong>24</strong><small>关联知识点</small></div></article>
            <article><span><AppIcon name="sparkles" /></span><div><strong>92%</strong><small>学习者推荐度</small></div></article>
          </section>

          <section class="section-card path-board">
            <div class="path-number-row" :style="{ gridTemplateColumns: `repeat(${displayPath.length}, minmax(0, 1fr))` }">
              <div v-for="(step, index) in displayPath" :key="`${step.id}-${index}`" class="path-number-item"><span :class="index >= 3 ? 'target' : ''">{{ index + 1 }}</span><i v-if="index < displayPath.length - 1" /></div>
            </div>
            <div class="path-card-row" :style="{ gridTemplateColumns: `repeat(${displayPath.length}, minmax(0, 1fr))` }">
              <RouterLink v-for="(step, index) in displayPath" :key="`${step.id}-${index}`" :to="`/nodes/${step.node_id}`" class="path-step-card">
                <h2>{{ step.displayLabel }}</h2><StatusBadge :value="step.displayType" :tone="index >= 3 ? 'success' : nodeTone(step)" />
                <p><AppIcon name="clock" :size="14" />约 {{ step.minutes }} 分钟</p><div>{{ step.displayDescription }}</div><small><AppIcon name="relation" :size="14" />{{ step.relatedCount }} 个知识点</small>
              </RouterLink>
            </div>
          </section>

          <section class="section-card path-advice"><AppIcon name="lightbulb" :size="24" /><div><h2>学习建议</h2><p>建议按照顺序学习各知识点，完成每个节点的学习和练习后再进入下一步，保持持续练习效果更佳。</p></div><AppButton icon="download" variant="secondary" @click="exportPath">导出路径</AppButton></section>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
