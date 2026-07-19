<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import SolarIcon from '../components/primitives/SolarIcon.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { useCourseStore } from '../stores/course.store'
import type { GraphNode, LearningPathResponse } from '../types'

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const loading = ref(true)
const error = ref('')
const selectedNodeId = ref<number | null>(null)
const pathResult = ref<LearningPathResponse | null>(null)
const targetNode = computed(() => pathResult.value?.path.find((node) => node.node_id === pathResult.value?.target_node_id) || pathResult.value?.path.at(-1) || null)
const prerequisites = computed(() => (pathResult.value?.path || []).filter((node) => node.node_id !== pathResult.value?.target_node_id))

async function resolveNodeId() {
  const routeNodeId = Number(route.params.nodeId)
  if (Number.isFinite(routeNodeId) && routeNodeId > 0) return routeNodeId
  if (!courseStore.courses.length) await courseStore.loadCourses()
  const course = courseStore.courses[0]
  if (!course) return null
  const graph = await graphApi.graph(course.id)
  return graph.nodes[0]?.node_id || null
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
    if (!route.params.nodeId) router.replace(`/learning-path/${nodeId}`)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

function nodeTone(node: GraphNode) {
  if (node.node_id === pathResult.value?.target_node_id) return 'success'
  if (node.type === '章节') return 'muted'
  return 'info'
}

watch(() => route.params.nodeId, load)
onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <div class="mb-8 text-sm text-[var(--kg-muted-foreground)]">学习路径 〉 前置知识链路</div>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载学习路径" />
        <EmptyState v-else-if="!pathResult || !pathResult.path.length" title="暂无学习路径" description="当前课程还没有可用于路径推荐的正式前置关系。" />
        <template v-else>
          <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <RouterLink :to="selectedNodeId ? `/nodes/${selectedNodeId}` : '/courses'">
                <AppButton icon="back" variant="secondary" size="sm">返回知识点</AppButton>
              </RouterLink>
              <div class="mt-6 flex items-center gap-3">
                <h1 class="text-[28px] font-extrabold">{{ targetNode?.label || '学习路径' }}</h1>
                <StatusBadge value="真实路径" tone="info" />
              </div>
              <p class="mt-3 text-[15px] text-[var(--kg-muted-foreground)]">基于正式图谱中的“前置关系”自动生成，只显示 Review 后入库的数据。</p>
            </div>
            <div class="flex gap-4">
              <AppButton icon="play">开始学习</AppButton>
            </div>
          </div>

          <section class="section-card mb-8 grid gap-4 p-6 md:grid-cols-3">
            <article class="flex items-center gap-4 border-r border-[var(--kg-border)] last:border-r-0">
              <div class="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[var(--kg-primary)]"><SolarIcon name="path" /></div>
              <div>
                <p class="text-2xl font-extrabold">{{ pathResult.path.length }}</p>
                <p class="text-sm text-[var(--kg-muted-foreground)]">路径节点</p>
              </div>
            </article>
            <article class="flex items-center gap-4 border-r border-[var(--kg-border)] last:border-r-0">
              <div class="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[var(--kg-primary)]"><SolarIcon name="book" /></div>
              <div>
                <p class="text-2xl font-extrabold">{{ prerequisites.length }}</p>
                <p class="text-sm text-[var(--kg-muted-foreground)]">前置节点</p>
              </div>
            </article>
            <article class="flex items-center gap-4 border-r border-[var(--kg-border)] last:border-r-0">
              <div class="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[var(--kg-primary)]"><SolarIcon name="relation" /></div>
              <div>
                <p class="text-2xl font-extrabold">{{ targetNode?.type || '知识点' }}</p>
                <p class="text-sm text-[var(--kg-muted-foreground)]">目标类型</p>
              </div>
            </article>
          </section>

          <section class="section-card overflow-x-auto p-8">
            <div class="min-w-[980px]">
              <div class="mb-8 grid items-center gap-4" :style="{ gridTemplateColumns: `repeat(${pathResult.path.length}, minmax(0, 1fr))` }">
                <div v-for="(step, index) in pathResult.path" :key="step.id" class="relative flex justify-center">
                  <div class="grid h-12 w-12 place-items-center rounded-full text-lg font-extrabold" :class="step.node_id === pathResult.target_node_id ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-[var(--kg-primary)]'">{{ index + 1 }}</div>
                  <div v-if="index < pathResult.path.length - 1" class="absolute left-1/2 top-6 h-0.5 w-full bg-gradient-to-r from-blue-200 to-emerald-200" />
                </div>
              </div>
              <div class="grid gap-4" :style="{ gridTemplateColumns: `repeat(${pathResult.path.length}, minmax(0, 1fr))` }">
                <RouterLink v-for="step in pathResult.path" :key="step.id" :to="`/nodes/${step.node_id}`" class="rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)] bg-white p-5 shadow-[var(--kg-shadow-card)]">
                  <h2 class="text-lg font-extrabold">{{ step.label }}</h2>
                  <StatusBadge class="mt-3" :value="step.node_id === pathResult.target_node_id ? '目标知识点' : step.type" :tone="nodeTone(step)" />
                  <p class="mt-4 text-sm leading-6 text-slate-600">{{ step.description || '暂无描述' }}</p>
                  <p class="mt-5 text-sm text-[var(--kg-muted-foreground)]">{{ step.chapter || '未标注章节' }}</p>
                </RouterLink>
              </div>
            </div>
          </section>

          <section class="section-card mt-8 flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <h2 class="font-extrabold">学习建议</h2>
              <p class="mt-2 text-sm text-[var(--kg-muted-foreground)]">按路径从左到右学习。若路径过短，优先补充“前置关系”并重新生成。</p>
            </div>
            <RouterLink v-if="courseStore.courses[0]" :to="`/courses/${courseStore.courses[0].id}/graph`">
              <AppButton icon="graph" variant="secondary">查看图谱</AppButton>
            </RouterLink>
          </section>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
