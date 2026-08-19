<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  IconArrowRight,
  IconBook,
  IconBookmark,
  IconBulb,
  IconCheck,
  IconDownload,
  IconNetwork,
  IconRoute,
  IconTarget,
} from '@tabler/icons-vue'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Button } from '../components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { withMinDelay } from '../lib/utils'
import { vSmoothCorner } from '../directives/smoothCorner'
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
  pathNodes.value.at(-1)?.node_id === pathResult.value?.target_node_id
    ? pathNodes.value.at(-1)
    : null
))
const prerequisiteCount = computed(() => Math.max(pathNodes.value.length - 1, 0))
const chapterCount = computed(() => new Set(pathNodes.value.map((node) => node.chapter).filter(Boolean)).size)
const prerequisiteNodes = computed(() => {
  if (!targetNode.value) return []
  return pathNodes.value.slice(0, -1).slice(0, 3)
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
    const nextPath = await withMinDelay(graphApi.path(nodeId, { signal: controller.signal }), 350)
    if (!isCurrentLoad(generation, controller)) return
    const pathTarget = nextPath.path.at(-1)
    if (nextPath.path.length > 0 && pathTarget?.node_id !== nextPath.target_node_id) {
      throw new Error('学习路径顺序异常，请重试。')
    }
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
  
    <MotionPage>
      <main class="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <!-- Page Header -->
        <PageHeader
          eyebrow="学习规划"
          :title="`掌握${targetNode?.label || '课程知识'}`"
          :description="pathSummary"
        >
          <template #actions>
            <div class="flex items-center gap-2.5">
              <span class="inline-flex items-center rounded-full border border-border/70 bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                系统推荐
              </span>
              <template v-if="pathNodes.length">
                <AppActionLink
                  :to="`/nodes/${pathNodes[0].node_id}`"
                  label="开始学习路径"
                  icon="play"
                  size="default"
                >
                  开始第一步
                </AppActionLink>
                <Button
                  variant="outline"
                  size="default"
                  :aria-label="saved ? '已标记本次学习路径' : '标记本次学习路径'"
                  @click="toggleSavedState"
                >
                  <IconBookmark
                    class="size-4"
                    :class="{ 'fill-current text-foreground': saved }"
                  />
                  <span>{{ saved ? '已标记' : '标记路径' }}</span>
                </Button>
              </template>
            </div>
          </template>
        </PageHeader>

        <!-- Error & Loading States -->
        <ErrorState
          v-if="error"
          class="mb-4"
          :message="error"
          show-retry
          @retry="load"
        />

        <!-- Learning Path Workspace Skeleton -->
        <div
          v-if="loading"
          class="w-full space-y-6"
          aria-label="加载学习路径"
          aria-live="polite"
          aria-busy="true"
        >
          <div class="rounded-2xl border border-border/80 bg-card p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="space-y-2">
              <Skeleton class="h-5 w-40 rounded-lg" />
              <Skeleton class="h-3.5 w-64 rounded-md" />
            </div>
            <Skeleton class="h-9 w-32 rounded-xl" />
          </div>

          <div class="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <Skeleton class="h-5 w-32 rounded-lg" />
            <div class="space-y-3">
              <Skeleton
                v-for="i in 4"
                :key="i"
                class="h-16 w-full rounded-xl"
              />
            </div>
          </div>
        </div>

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

        <!-- Main Content -->
        <template v-else>
          <!-- Path Overview Ribbon Card -->
          <section
            v-smooth-corner
            class="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card p-4.5 shadow-xs"
          >
            <div class="space-y-0.5 min-w-[200px]">
              <strong class="text-sm font-bold text-foreground block">
                学习顺序已生成，共 {{ pathNodes.length }} 步
              </strong>
              <small class="text-xs text-muted-foreground block">
                路径仅依据正式图谱中的前置关系生成，不虚构完成度。
              </small>
            </div>

            <div class="flex items-center gap-4 text-xs border-t md:border-t-0 md:border-l border-border/60 pt-3 md:pt-0 md:pl-5 shrink-0 flex-wrap">
              <div class="flex items-center gap-2">
                <IconRoute class="size-4 text-muted-foreground" />
                <div>
                  <div class="font-mono text-foreground font-bold leading-none">
                    {{ pathNodes.length }} 步
                  </div>
                  <div class="text-[10px] text-muted-foreground mt-0.5">
                    推荐顺序
                  </div>
                </div>
              </div>
              <span class="text-border">·</span>
              <div class="flex items-center gap-2">
                <IconNetwork class="size-4 text-muted-foreground" />
                <div>
                  <div class="font-mono text-foreground font-bold leading-none">
                    {{ prerequisiteCount }} 个
                  </div>
                  <div class="text-[10px] text-muted-foreground mt-0.5">
                    前置知识点
                  </div>
                </div>
              </div>
              <span class="text-border">·</span>
              <div class="flex items-center gap-2">
                <IconBook class="size-4 text-muted-foreground" />
                <div>
                  <div class="font-mono text-foreground font-bold leading-none">
                    {{ chapterCount }} 章
                  </div>
                  <div class="text-[10px] text-muted-foreground mt-0.5">
                    涉及范围
                  </div>
                </div>
              </div>
              <span class="text-border">·</span>
              <div class="flex items-center gap-2">
                <IconTarget class="size-4 text-muted-foreground" />
                <div>
                  <div class="font-mono text-foreground font-bold leading-none">
                    {{ targetNode?.type || '—' }}
                  </div>
                  <div class="text-[10px] text-muted-foreground mt-0.5">
                    目标类型
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- 2-Column Workspace -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <!-- Left: Path Steps Timeline (7 or 8 cols) -->
            <section
              v-smooth-corner
              class="lg:col-span-7 xl:col-span-8 flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4"
            >
              <div class="flex items-center justify-between border-b border-border/50 pb-3.5">
                <div class="space-y-0.5">
                  <h2 class="text-base font-bold tracking-tight text-foreground">
                    学习路线
                  </h2>
                  <p class="text-xs text-muted-foreground">
                    点击任一步查看知识详情与关联资料
                  </p>
                </div>
                <span class="text-[11px] font-mono text-muted-foreground">
                  共 {{ pathNodes.length }} 个节点
                </span>
              </div>

              <!-- Step Timeline List with Vertical Connector -->
              <ol class="path-step-list relative pl-6 space-y-4 before:absolute before:left-3.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-border/60">
                <li
                  v-for="(step, index) in pathNodes"
                  :key="step.node_id"
                  class="relative group"
                  :class="{ 'is-target': step.node_id === targetNode?.node_id }"
                >
                  <!-- Node Ring on the Connector Line -->
                  <div
                    class="absolute -left-6 top-4 flex size-4 -translate-x-1/2 items-center justify-center rounded-full bg-background ring-4 ring-background z-10"
                  >
                    <div
                      class="size-2.5 rounded-full transition-transform group-hover:scale-125"
                      :class="[
                        step.node_id === targetNode?.node_id
                          ? 'bg-amber-500 ring-2 ring-amber-500/30 animate-pulse'
                          : index === 0
                            ? 'bg-indigo-500 ring-2 ring-indigo-500/30'
                            : 'bg-muted-foreground/60'
                      ]"
                    />
                  </div>

                  <AppCardLink
                    :to="`/nodes/${step.node_id}`"
                    :label="`学习第 ${index + 1} 步：${step.label}`"
                    class="flex items-start gap-3.5 rounded-xl border border-border/80 bg-card p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-xs group-hover:bg-muted/15"
                    :class="{ 'ring-1 ring-amber-500/30 border-amber-500/40 bg-amber-500/5': step.node_id === targetNode?.node_id }"
                  >
                    <!-- Index Number Pill -->
                    <div
                      class="flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors mt-0.5"
                      :class="[
                        step.node_id === targetNode?.node_id
                          ? 'bg-amber-500 text-black shadow-xs font-bold'
                          : index === 0
                            ? 'bg-indigo-500 text-white shadow-xs font-bold'
                            : 'bg-muted text-muted-foreground border border-border/60',
                      ]"
                    >
                      <span class="path-step-index">{{ index + 1 }}</span>
                    </div>

                    <!-- Step Content -->
                    <div class="min-w-0 flex-1 space-y-1.5">
                      <div class="flex items-center justify-between gap-2">
                        <div class="min-w-0">
                          <span class="text-[10px] font-mono text-muted-foreground block truncate">
                            {{ step.chapter || (index === 0 ? '第一步 · 起点' : `第 ${index + 1} 步`) }}
                          </span>
                          <h3 class="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                            {{ step.label }}
                          </h3>
                        </div>

                        <StatusBadge
                          :value="step.node_id === targetNode?.node_id ? '最终目标' : step.type"
                          :tone="step.node_id === targetNode?.node_id ? 'warning' : nodeTone(step)"
                        />
                      </div>

                      <p class="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {{ step.description || '查看知识点详情、关联关系和配套学习资源。' }}
                      </p>

                      <div class="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground group-hover:text-primary pt-0.5 transition-colors">
                        <span class="path-step-open">进入学习此节点</span>
                        <IconArrowRight class="size-3 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </AppCardLink>
                </li>
              </ol>
            </section>

            <!-- Right: Support Sidebars (4 or 5 cols) -->
            <aside class="lg:col-span-5 xl:col-span-4 space-y-5">
              <!-- Prerequisites Panel -->
              <section
                v-smooth-corner
                class="rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-3.5"
              >
                <div class="flex items-center gap-3">
                  <div class="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-muted/40 text-foreground">
                    <IconNetwork class="size-4.5" />
                  </div>
                  <div>
                    <h2 class="text-sm font-bold text-foreground">
                      开始前先掌握
                    </h2>
                    <p class="text-[11px] text-muted-foreground">
                      建议优先掌握的前置知识
                    </p>
                  </div>
                </div>

                <ul
                  v-if="prerequisiteNodes.length"
                  class="path-prerequisite-list space-y-2"
                >
                  <li
                    v-for="prerequisite in prerequisiteNodes"
                    :key="prerequisite.node_id"
                    class="flex items-center gap-2.5 rounded-xl border border-border/60 bg-muted/30 p-2.5 text-xs"
                  >
                    <IconCheck class="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div class="min-w-0 flex-1">
                      <strong class="font-semibold text-foreground block truncate">{{ prerequisite.label }}</strong>
                      <small class="text-[10px] text-muted-foreground block truncate">{{ prerequisite.type }} · {{ prerequisite.chapter || '正式图谱节点' }}</small>
                    </div>
                  </li>
                </ul>

                <p
                  v-else
                  class="text-xs text-muted-foreground p-3 rounded-xl border border-dashed border-border/60 bg-muted/20 text-center"
                >
                  无需先修，可直接开始。
                </p>

                <AppActionLink
                  v-if="prerequisiteNodes[0]"
                  :to="`/nodes/${prerequisiteNodes[0].node_id}`"
                  label="查看先修知识"
                  icon="next"
                  class="w-full justify-center"
                >
                  查看先修知识
                </AppActionLink>
              </section>

              <!-- Target Node Detail Panel -->
              <section
                v-smooth-corner
                class="rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4"
              >
                <div class="flex items-center gap-3">
                  <div class="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-muted/40 text-foreground">
                    <IconTarget class="size-4.5" />
                  </div>
                  <div class="min-w-0 flex-1">
                    <h2 class="text-sm font-bold text-foreground truncate">
                      {{ targetNode?.label }}
                    </h2>
                    <p class="text-[11px] text-muted-foreground truncate">
                      {{ targetNode?.description || '完成前置知识后，进入目标节点学习并查看相关资源。' }}
                    </p>
                  </div>
                </div>

                <dl class="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-2 text-xs">
                  <div class="flex justify-between">
                    <dt class="text-muted-foreground">
                      知识类型
                    </dt>
                    <dd class="font-medium text-foreground">
                      {{ targetNode?.type }}
                    </dd>
                  </div>
                  <div class="flex justify-between">
                    <dt class="text-muted-foreground">
                      所属章节
                    </dt>
                    <dd class="font-medium text-foreground">
                      {{ targetNode?.chapter || '暂未归类' }}
                    </dd>
                  </div>
                </dl>

                <div class="flex items-start gap-2.5 p-3 rounded-xl border border-border/60 bg-muted/20 text-xs text-muted-foreground leading-relaxed">
                  <IconBulb class="size-4 text-foreground shrink-0 mt-0.5" />
                  <p class="text-[11px]">
                    路径由正式图谱的前置关系生成，实际学习时长以资源内容为准。
                  </p>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  class="w-full rounded-xl h-8 text-xs gap-1.5 shadow-2xs"
                  @click="exportPath"
                >
                  <IconDownload class="size-3.5" />
                  <span>导出路径</span>
                </Button>
              </section>
            </aside>
          </div>
        </template>
      </main>
    </MotionPage>
  
</template>

