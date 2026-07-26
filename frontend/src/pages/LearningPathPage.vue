<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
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

const pathNodes = computed(() => pathResult.value?.path ?? [])
const targetNode = computed(() =>
  pathNodes.value.find((node) => node.node_id === pathResult.value?.target_node_id)
  ?? pathNodes.value.at(-1)
  ?? null,
)
const prerequisiteCount = computed(() => Math.max(pathNodes.value.length - 1, 0))
const chapterCount = computed(() => new Set(pathNodes.value.map((node) => node.chapter).filter(Boolean)).size)

async function resolveNodeId() {
  const routeNodeId = Number(route.params.nodeId)
  if (Number.isFinite(routeNodeId) && routeNodeId > 0) return routeNodeId
  if (!courseStore.courses.length) await courseStore.loadCourses()
  const course = [...courseStore.courses].sort((a, b) => b.node_count - a.node_count || a.id - b.id)[0]
  if (!course) return null
  courseId.value = course.id
  const graph = await graphApi.graph(course.id)
  return graph.nodes.find((node) => node.label === '深度学习')?.node_id
    || graph.nodes.find((node) => node.label === '机器学习')?.node_id
    || graph.nodes[0]?.node_id
    || null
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
    if (!route.params.nodeId) await router.replace(`/learning-path/${nodeId}`)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

function nodeTone(node: GraphNode) {
  if (node.node_id === targetNode.value?.node_id) return 'success'
  return node.type === '章节' ? 'muted' : 'info'
}

function exportPath() {
  if (!pathNodes.value.length) return
  const text = pathNodes.value.map((node, index) => `${index + 1}. ${node.label}（${node.type}）`).join('\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  link.download = `${targetNode.value?.label || '学习目标'}学习路径.txt`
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
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载学习路径" />
        <EmptyState
          v-else-if="!pathResult || !pathNodes.length"
          title="暂无学习路径"
          description="当前目标还没有可用于路径推荐的正式前置关系。"
        />
        <template v-else>
          <header class="path-hero">
            <div class="path-heading">
              <span class="path-eyebrow"><AppIcon name="sparkles" :size="15" />智能学习规划</span>
              <div class="path-title-row">
                <h1>{{ targetNode?.label }}学习路径</h1>
                <StatusBadge value="系统推荐" tone="info" />
              </div>
              <p>根据知识图谱的正式前置关系生成，从基础节点依次学习到目标知识点。</p>
            </div>
            <div class="path-hero-actions">
              <AppActionLink :to="`/nodes/${pathNodes[0].node_id}`" label="开始学习路径" icon="play">开始学习</AppActionLink>
              <AppButton icon="bookmark" size="hero" variant="secondary-outline" @click="saved = !saved">
                {{ saved ? '已保存' : '保存路径' }}
              </AppButton>
            </div>
          </header>

          <section class="path-stat-grid" aria-label="路径概览">
            <article class="path-stat-card">
              <span><AppIcon name="path" /></span>
              <div><strong>{{ pathNodes.length }}</strong><small>学习步骤</small></div>
            </article>
            <article class="path-stat-card">
              <span data-tone="green"><AppIcon name="relation" /></span>
              <div><strong>{{ prerequisiteCount }}</strong><small>前置知识点</small></div>
            </article>
            <article class="path-stat-card">
              <span data-tone="purple"><AppIcon name="book" /></span>
              <div><strong>{{ chapterCount || 1 }}</strong><small>涉及章节</small></div>
            </article>
            <article class="path-stat-card">
              <span data-tone="amber"><AppIcon name="target" /></span>
              <div><strong>{{ targetNode?.type }}</strong><small>目标类型</small></div>
            </article>
          </section>

          <div class="path-workspace-grid">
            <section class="path-workspace">
              <div class="path-workspace-header">
                <div>
                  <span class="section-eyebrow">推荐顺序</span>
                  <h2>你的学习路线</h2>
                </div>
                <small>共 {{ pathNodes.length }} 步</small>
              </div>
              <ol class="path-step-list">
                <li v-for="(step, index) in pathNodes" :key="step.node_id" :class="{ 'is-target': step.node_id === targetNode?.node_id }">
                  <span class="path-step-index">{{ index + 1 }}</span>
                  <AppCardLink :to="`/nodes/${step.node_id}`" :label="`学习第 ${index + 1} 步：${step.label}`">
                    <div class="path-step-content">
                      <div class="path-step-heading">
                        <div>
                          <small>{{ step.chapter || `第 ${index + 1} 步` }}</small>
                          <h3>{{ step.label }}</h3>
                        </div>
                        <StatusBadge :value="step.node_id === targetNode?.node_id ? '学习目标' : step.type" :tone="nodeTone(step)" />
                      </div>
                      <p>{{ step.description || '查看知识点详情、关联关系与配套学习资源。' }}</p>
                      <span class="path-step-open">查看知识点 <AppIcon name="next" :size="14" /></span>
                    </div>
                  </AppCardLink>
                </li>
              </ol>
            </section>

            <aside class="path-support">
              <section class="path-focus-card">
                <span class="section-eyebrow">本次目标</span>
                <div class="path-focus-icon"><AppIcon name="target" :size="24" /></div>
                <h2>{{ targetNode?.label }}</h2>
                <p>{{ targetNode?.description || '完成前置知识后，进入目标节点学习并查看相关资源。' }}</p>
                <dl>
                  <div><dt>知识类型</dt><dd>{{ targetNode?.type }}</dd></div>
                  <div><dt>所属章节</dt><dd>{{ targetNode?.chapter || '暂未归类' }}</dd></div>
                </dl>
              </section>

              <section class="path-advice">
                <AppIcon name="lightbulb" :size="22" />
                <div>
                  <h2>学习建议</h2>
                  <p>按顺序完成每一步，再进入目标节点，可减少知识断层。</p>
                </div>
                <AppButton icon="download" variant="secondary" @click="exportPath">导出路径</AppButton>
              </section>
            </aside>
          </div>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
