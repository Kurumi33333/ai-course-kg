<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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
import { Progress } from '../components/ui/progress'
import { uiConfig } from '../design/tokens'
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
const exportedUrl = ref<string | null>(null)
let exportTimer: number | null = null
let loadGeneration = 0
let loadController: AbortController | null = null

const pathNodes = computed(() => pathResult.value?.path ?? [])
const targetNode = computed(() => (
  pathNodes.value.find((node) => node.node_id === pathResult.value?.target_node_id)
  ?? pathNodes.value.at(-1)
  ?? null
))
const prerequisiteCount = computed(() => Math.max(pathNodes.value.length - 1, 0))
const chapterCount = computed(() => new Set(pathNodes.value.map((node) => node.chapter).filter(Boolean)).size)
const prerequisiteNodes = computed(() => {
  const targetNodeId = pathResult.value?.target_node_id
  return pathNodes.value.filter((node) => node.node_id !== targetNodeId).slice(0, 3)
})
const pathSummary = computed(() => {
  const first = pathNodes.value[0]?.label
  const target = targetNode.value?.label
  if (!first || !target) return '按正式前置关系逐步完成学习。'
  return `从“${first}”开始，依次完成 ${pathNodes.value.length} 个步骤，最终掌握“${target}”。`
})

const savedPathKey = computed(() => (
  `kg-learning-path:${courseId.value ?? 'unknown'}:${selectedNodeId.value ?? 'unknown'}`
))

function loadSavedState() {
  saved.value = false
  if (!selectedNodeId.value || !courseId.value) return
  try {
    saved.value = localStorage.getItem(savedPathKey.value) === 'true'
  } catch {
    saved.value = false
  }
}

function toggleSavedState() {
  saved.value = !saved.value
  try {
    if (saved.value) localStorage.setItem(savedPathKey.value, 'true')
    else localStorage.removeItem(savedPathKey.value)
  } catch {
    // Persistence is best effort when storage is unavailable.
  }
}

function isCurrentLoad(generation: number, controller: AbortController) {
  return generation === loadGeneration && loadController === controller && !controller.signal.aborted
}

async function resolveNodeId(signal: AbortSignal, generation: number) {
  const routeNodeId = Number(route.params.nodeId)
  if (Number.isFinite(routeNodeId) && routeNodeId > 0) return { nodeId: routeNodeId, courseId: null }
  if (courseStore.courseTotal === 0 || courseStore.courses.length < courseStore.courseTotal) {
    await courseStore.loadAllCourses({ signal })
  }
  if (generation !== loadGeneration || signal.aborted) return { nodeId: null, courseId: null }
  const course = [...courseStore.courses].sort((a, b) => b.node_count - a.node_count || a.id - b.id)[0]
  if (!course) return { nodeId: null, courseId: null }
  const graph = await graphApi.graph(course.id, { signal })
  if (generation !== loadGeneration || signal.aborted) return { nodeId: null, courseId: null }
  return { nodeId: graph.nodes[0]?.node_id || null, courseId: course.id }
}

async function load() {
  const generation = ++loadGeneration
  loadController?.abort()
  const controller = new AbortController()
  loadController = controller
  loading.value = true
  error.value = ''
  courseId.value = null
  pathResult.value = null
  try {
    const resolved = await resolveNodeId(controller.signal, generation)
    if (!isCurrentLoad(generation, controller)) return
    const nodeId = resolved.nodeId
    courseId.value = resolved.courseId
    selectedNodeId.value = nodeId
    if (!nodeId) return
    const nextPath = await graphApi.path(nodeId, { signal: controller.signal })
    if (!isCurrentLoad(generation, controller)) return
    pathResult.value = nextPath
    if (!courseId.value && pathResult.value.path[0]) {
      const detail = await graphApi.node(pathResult.value.path[0].node_id, { signal: controller.signal })
      if (!isCurrentLoad(generation, controller)) return
      courseId.value = detail.course_id
    }
    if (!route.params.nodeId && isCurrentLoad(generation, controller)) await router.replace(`/learning-path/${nodeId}`)
  } catch (caught) {
    if (isCurrentLoad(generation, controller) && !controller.signal.aborted) error.value = errorText(caught)
  } finally {
    const current = isCurrentLoad(generation, controller)
    if (loadController === controller) loadController = null
    if (current) loading.value = false
  }
}

function nodeTone(node: GraphNode) {
  if (node.node_id === targetNode.value?.node_id) return 'success'
  return node.type === '章节' ? 'muted' : 'info'
}

function releaseExportUrl() {
  if (!exportedUrl.value) return
  URL.revokeObjectURL(exportedUrl.value)
  exportedUrl.value = null
  exportTimer = null
}

function exportPath() {
  if (!pathNodes.value.length) return
  releaseExportUrl()
  const content = pathNodes.value.map((node, index) => `${index + 1}. ${node.label}（${node.type}）`).join('\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  exportedUrl.value = url
  const link = document.createElement('a')
  link.href = url
  link.download = `${targetNode.value?.label || '学习目标'}学习路径.txt`
  link.click()
  exportTimer = window.setTimeout(releaseExportUrl, uiConfig.exportReleaseDelayMs)
}

watch(() => route.params.nodeId, load)
watch([courseId, selectedNodeId], loadSavedState, { immediate: true })
onMounted(load)
onBeforeUnmount(() => {
  loadGeneration += 1
  loadController?.abort()
  loadController = null
  if (exportTimer !== null) window.clearTimeout(exportTimer)
  releaseExportUrl()
})
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="learning-page-container learning-page-optimized">
        <header class="path-hero">
          <div class="path-heading">
            <span class="path-eyebrow"><AppIcon
              name="path"
              :size="15"
            /> 学习规划</span>
            <div class="path-title-row">
              <h1>掌握{{ targetNode?.label || '课程知识' }}</h1>
              <StatusBadge
                value="系统推荐"
                tone="info"
              />
            </div>
            <p>{{ pathSummary }}</p>
          </div>
          <div
            v-if="pathNodes.length"
            class="path-hero-actions"
          >
            <AppActionLink
              :to="`/nodes/${pathNodes[0].node_id}`"
              label="开始学习路径"
              icon="play"
            >
              开始第一步
            </AppActionLink>
            <AppButton
              icon="bookmark"
              size="hero"
              variant="secondary-outline"
              :pressed="saved"
              :aria-label="saved ? '已标记本次学习路径' : '标记本次学习路径'"
              @click="toggleSavedState"
            >
              {{ saved ? '已标记' : '标记路径' }}
            </AppButton>
          </div>
        </header>

        <ErrorState
          v-if="error"
          class="mb-4"
          :message="error"
          show-retry
          @retry="load"
        />
        <LoadingState
          v-if="loading"
          label="加载学习路径"
        />
        <EmptyState
          v-else-if="!pathResult || !pathNodes.length"
          icon="path"
          title="暂无可用推荐路径"
          description="当前目标没有正式前置关系，系统无法生成学习路径。请先从知识图谱选择有前置关系的知识点。"
        >
          <AppActionLink
            :to="courseId ? `/courses/${courseId}/graph` : '/courses'"
            label="从知识图谱选择目标"
            icon="graph"
          >
            从知识图谱选择目标
          </AppActionLink>
        </EmptyState>
        <template v-else>
          <section
            class="path-progress-panel"
            aria-label="学习进度"
          >
            <div
              class="path-progress-ring"
              aria-hidden="true"
            >
              <AppIcon name="path" />
            </div>
            <div class="path-progress-copy">
              <span class="section-eyebrow">学习进度</span>
              <strong>已规划 {{ pathNodes.length }} 步</strong>
              <small>完成度未由当前 API 提供，以下仅展示正式图谱推荐顺序。</small>
              <Progress
                :model-value="0"
                class="path-progress-bar"
                aria-label="当前完成度未由 API 提供"
              />
            </div>
          </section>
          <section
            class="path-meta-strip"
            aria-label="路径概览"
          >
            <div><AppIcon name="path" /><span><strong>{{ pathNodes.length }} 步</strong><small>推荐顺序</small></span></div>
            <div><AppIcon name="relation" /><span><strong>{{ prerequisiteCount }} 个</strong><small>前置知识点</small></span></div>
            <div><AppIcon name="book" /><span><strong>{{ chapterCount }} 章</strong><small>涉及范围</small></span></div>
            <div><AppIcon name="target" /><span><strong>{{ targetNode?.type }}</strong><small>目标类型</small></span></div>
          </section>

          <div class="path-workspace-grid">
            <section class="path-workspace">
              <div class="path-workspace-header">
                <div>
                  <span class="section-eyebrow">按顺序完成</span>
                  <h2>学习路线</h2>
                </div>
                <small>点击任一步查看知识与资料</small>
              </div>
              <ol class="path-step-list">
                <li
                  v-for="(step, index) in pathNodes"
                  :key="step.node_id"
                  :class="{ 'is-target': step.node_id === targetNode?.node_id }"
                >
                  <span class="path-step-index">{{ index + 1 }}</span>
                  <AppCardLink
                    :to="`/nodes/${step.node_id}`"
                    :label="`学习第 ${index + 1} 步：${step.label}`"
                  >
                    <div class="path-step-content">
                      <div class="path-step-heading">
                        <div>
                          <small>{{ step.chapter || `第 ${index + 1} 步` }}</small>
                          <h3>{{ step.label }}</h3>
                        </div>
                        <StatusBadge
                          :value="step.node_id === targetNode?.node_id ? '学习目标' : step.type"
                          :tone="nodeTone(step)"
                        />
                      </div>
                      <p>{{ step.description || '查看知识点详情、关联关系和配套学习资源。' }}</p>
                      <span class="path-step-open">查看知识点 <AppIcon
                        name="next"
                        :size="14"
                      /></span>
                    </div>
                  </AppCardLink>
                </li>
              </ol>
            </section>

            <aside class="path-support">
              <section class="path-guide-panel path-prerequisites-panel">
                <span class="path-guide-icon"><AppIcon
                  name="relation"
                  :size="22"
                /></span>
                <div>
                  <span class="section-eyebrow">先修知识</span>
                  <h2>开始前先掌握</h2>
                </div>
                <ul
                  v-if="prerequisiteNodes.length"
                  class="path-prerequisite-list"
                >
                  <li
                    v-for="prerequisite in prerequisiteNodes"
                    :key="prerequisite.node_id"
                  >
                    <AppIcon
                      name="check"
                      :size="15"
                    />
                    <span>
                      <strong>{{ prerequisite.label }}</strong>
                      <small>{{ prerequisite.type }} · {{ prerequisite.chapter || '正式图谱节点' }}</small>
                    </span>
                  </li>
                </ul>
                <p
                  v-else
                  class="path-prerequisite-empty"
                >
                  无需先修，可直接开始。
                </p>
                <AppActionLink
                  v-if="prerequisiteNodes[0]"
                  :to="`/nodes/${prerequisiteNodes[0].node_id}`"
                  label="查看先修知识"
                  icon="next"
                >
                  查看先修知识
                </AppActionLink>
              </section>
              <section class="path-guide-panel">
                <span class="path-guide-icon"><AppIcon
                  name="target"
                  :size="22"
                /></span>
                <div>
                  <span class="section-eyebrow">最终目标</span>
                  <h2>{{ targetNode?.label }}</h2>
                  <p>{{ targetNode?.description || '完成前置知识后，进入目标节点学习并查看相关资源。' }}</p>
                </div>
                <dl>
                  <div><dt>知识类型</dt><dd>{{ targetNode?.type }}</dd></div>
                  <div><dt>所属章节</dt><dd>{{ targetNode?.chapter || '暂未归类' }}</dd></div>
                </dl>
                <div class="path-guide-advice">
                  <AppIcon
                    name="lightbulb"
                    :size="18"
                  />
                  <p>路径由正式图谱的前置关系生成，实际学习时长以资源内容为准。</p>
                </div>
                <AppButton
                  icon="download"
                  variant="secondary"
                  @click="exportPath"
                >
                  导出路径
                </AppButton>
              </section>
            </aside>
          </div>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
