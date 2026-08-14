<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseApi, graphApi } from '../api'
import { errorText } from '../api/client'
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppIconButton from '../components/primitives/AppIconButton.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { vSmoothCorner } from '../directives/smoothCorner'
import { Button } from '../components/ui/button'
import { Checkbox } from '../components/ui/checkbox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '../components/ui/input-group'
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { graphPalette, uiConfig } from '../design/tokens'
import { useCourseStore } from '../stores/course.store'
import type { GraphNode, GraphResponse, KnowledgeNode } from '../types'

type NodeDetail = KnowledgeNode & {
  prerequisites?: KnowledgeNode[]
  successors?: KnowledgeNode[]
  applications?: KnowledgeNode[]
  related?: KnowledgeNode[]
  contains?: KnowledgeNode[]
  contained_by?: KnowledgeNode[]
}

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const graphRef = ref<InstanceType<typeof KnowledgeGraph> | null>(null)
const graphShell = ref<HTMLElement | null>(null)
const graph = ref<GraphResponse>({ nodes: [], edges: [] })
const loading = ref(true)
const error = ref('')
const detailError = ref('')
const query = ref('')
const filterOpen = ref(false)
const layoutMode = ref<'circular' | 'force'>('circular')
const showEdgeLabels = ref(false)
const selectedTypes = ref<string[]>([])
const selectedNode = ref<GraphNode | null>(null)
const selectedNodeDetail = ref<NodeDetail | null>(null)
const detailLoading = ref(false)
const legendOpen = ref(false)
const miniMapOpen = ref(false)
const courseId = computed(() => Number(route.params.courseId))
const currentCourse = computed(() => (
  courseStore.currentCourse?.id === courseId.value ? courseStore.currentCourse : null
))
const graphSummary = computed(() => ({
  nodes: graph.value.nodes.length,
  relations: graph.value.edges.length,
}))
const filterLabel = computed(() => selectedTypes.value.length ? `筛选 ${selectedTypes.value.length}` : '筛选')
const graphLegend = [
  { label: '概念', color: graphPalette.concept },
  { label: '算法', color: graphPalette.algorithm },
  { label: '模型', color: graphPalette.model },
  { label: '应用', color: graphPalette.application },
  { label: '章节', color: graphPalette.chapter },
] as const
const graphRelationLegend = [
  { label: '前置', color: graphPalette.prerequisite },
  { label: '包含', color: graphPalette.relation },
  { label: '应用', color: graphPalette.application },
  { label: '相关', color: graphPalette.chapter },
] as const
const nodeTypes = computed(() => graphLegend.map((item) => item.label))
const selectedRelated = computed(() => [
  ...(selectedNodeDetail.value?.prerequisites || []),
  ...(selectedNodeDetail.value?.successors || []),
  ...(selectedNodeDetail.value?.applications || []),
  ...(selectedNodeDetail.value?.related || []),
].filter((item, index, values) => values.findIndex((candidate) => candidate.id === item.id) === index))
const highlighted = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  const ids = graph.value.nodes
    .filter((node) => keyword && `${node.label} ${node.type} ${node.chapter || ''}`.toLowerCase().includes(keyword))
    .map((node) => node.node_id)
  if (selectedNode.value && !ids.includes(selectedNode.value.node_id)) ids.push(selectedNode.value.node_id)
  return ids
})
const displayGraph = computed<GraphResponse>(() => {
  const nodes = selectedTypes.value.length
    ? graph.value.nodes.filter((node) => selectedTypes.value.includes(node.type))
    : graph.value.nodes
  const nodeIds = new Set(nodes.map((node) => node.id))
  return {
    nodes,
    edges: graph.value.edges.filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)),
  }
})

let courseLoadVersion = 0
let courseLoadController: AbortController | null = null
let nodeDetailVersion = 0
let nodeDetailController: AbortController | null = null

function isCurrentCourseLoad(version: number, requestedCourseId: number) {
  return version === courseLoadVersion && requestedCourseId === courseId.value
}

function isCurrentNodeDetail(version: number, requestedCourseId: number, courseVersion: number) {
  return version === nodeDetailVersion
    && courseVersion === courseLoadVersion
    && requestedCourseId === courseId.value
}

function abortNodeDetail() {
  nodeDetailVersion += 1
  nodeDetailController?.abort()
  nodeDetailController = null
  detailLoading.value = false
}

function restorePagePosition(position: { left: number; top: number }) {
  nextTick(() => {
    requestAnimationFrame(() => {
      if (window.scrollX === position.left && window.scrollY === position.top) return
      window.scrollTo({ left: position.left, top: position.top, behavior: 'auto' })
    })
  })
}

async function load() {
  const requestedCourseId = courseId.value
  const version = ++courseLoadVersion
  courseLoadController?.abort()
  const controller = new AbortController()
  courseLoadController = controller
  abortNodeDetail()
  loading.value = true
  error.value = ''
  courseStore.currentCourse = null
  graph.value = { nodes: [], edges: [] }
  selectedNode.value = null
  selectedNodeDetail.value = null
  try {
    const [allCourses, course] = await Promise.all([
      courseStore.loadAllCourses({ signal: controller.signal }),
      courseApi.detail(requestedCourseId, { signal: controller.signal }),
    ])
    if (!allCourses || !isCurrentCourseLoad(version, requestedCourseId) || controller.signal.aborted) return
    courseStore.currentCourse = course
    const graphResponse = await graphApi.graph(requestedCourseId, { signal: controller.signal })
    if (!isCurrentCourseLoad(version, requestedCourseId) || controller.signal.aborted) return
    graph.value = graphResponse
    selectedTypes.value = []
    if (graphResponse.nodes[0]) void openNode(graphResponse.nodes[0].node_id)
  } catch (caught) {
    if (isCurrentCourseLoad(version, requestedCourseId) && !controller.signal.aborted) error.value = errorText(caught)
  } finally {
    if (courseLoadController === controller) courseLoadController = null
    if (isCurrentCourseLoad(version, requestedCourseId)) loading.value = false
  }
}

function changeCourse(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number') return
  const id = Number(value)
  if (id && id !== courseId.value) void router.push(`/courses/${id}/graph`)
}

function changeLayout(value: unknown) {
  if (value === 'circular' || value === 'force') layoutMode.value = value
}

function toggleType(type: string) {
  selectedTypes.value = selectedTypes.value.includes(type)
    ? selectedTypes.value.filter((item) => item !== type)
    : [...selectedTypes.value, type]
}

async function fullscreen() {
  if (!graphShell.value) return
  if (document.fullscreenElement) await document.exitFullscreen()
  else await graphShell.value.requestFullscreen()
  await nextTick()
  graphRef.value?.fitView()
}

async function openNode(nodeId: number) {
  const node = graph.value.nodes.find((item) => item.node_id === nodeId)
  if (!node) return
  const pagePosition = { left: window.scrollX, top: window.scrollY }
  const requestedCourseId = courseId.value
  const courseVersion = courseLoadVersion
  const version = ++nodeDetailVersion
  nodeDetailController?.abort()
  const controller = new AbortController()
  nodeDetailController = controller
  selectedNode.value = node
  selectedNodeDetail.value = null
  detailError.value = ''
  detailLoading.value = true
  try {
    const detail = await graphApi.node(nodeId, { signal: controller.signal })
    if (!isCurrentNodeDetail(version, requestedCourseId, courseVersion) || controller.signal.aborted) return
    selectedNodeDetail.value = detail as unknown as NodeDetail
  } catch (caught) {
    if (isCurrentNodeDetail(version, requestedCourseId, courseVersion) && !controller.signal.aborted) detailError.value = errorText(caught)
  } finally {
    if (nodeDetailController === controller) {
      nodeDetailController = null
      if (isCurrentNodeDetail(version, requestedCourseId, courseVersion)) detailLoading.value = false
    }
    restorePagePosition(pagePosition)
  }
}

watch(() => route.params.courseId, load)
onMounted(load)
onBeforeUnmount(() => {
  courseLoadVersion += 1
  courseLoadController?.abort()
  courseLoadController = null
  abortNodeDetail()
})
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="graph-page-container graph-page-optimized">
        <PageHeader
          class="graph-page-heading"
          eyebrow="知识空间"
          title="知识图谱"
          :description="`${currentCourse?.name || '当前课程'} · 探索课程概念、算法与关系。`"
        >
          <template #actions>
            <div
              class="graph-page-summary"
              aria-label="图谱概览"
            >
              <span><strong>{{ graphSummary.nodes }}</strong><small>知识点</small></span>
              <span><strong>{{ graphSummary.relations }}</strong><small>知识关系</small></span>
            </div>
          </template>
        </PageHeader>

        <ErrorState
          v-if="error"
          class="mb-4"
          :message="error"
          show-retry
          @retry="load"
        >
          <template #actions>
            <AppActionLink
              to="/courses"
              label="返回课程管理"
              icon="back"
            >
              返回课程管理
            </AppActionLink>
          </template>
        </ErrorState>
        <LoadingState
          v-if="loading"
          label="加载图谱"
        />
        <section
          v-else-if="!error"
          ref="graphShell"
          v-smooth-corner
          class="graph-workspace"
        >
          <div class="graph-command-bar">
            <div class="graph-course-select">
              <AppIcon name="book" />
              <span>
                <small>当前课程</small>
                <Select
                  :model-value="String(courseId)"
                  @update:model-value="changeCourse"
                >
                  <SelectTrigger
                    aria-label="当前课程"
                    class="graph-course-select-trigger"
                  >
                    <SelectValue :placeholder="currentCourse?.name || '选择课程'" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem
                        v-for="course in courseStore.courses"
                        :key="course.id"
                        :value="String(course.id)"
                      >
                        {{ course.name }}
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </span>
            </div>
            <InputGroup class="graph-search">
              <InputGroupAddon>
                <AppIcon name="search" />
              </InputGroupAddon>
              <InputGroupInput
                v-model="query"
                placeholder="搜索知识点、关键概念..."
                aria-label="搜索图谱节点"
              />
              <InputGroupAddon
                v-if="query"
                align="inline-end"
              >
                <small>{{ highlighted.length }} 项</small>
              </InputGroupAddon>
            </InputGroup>
            <div class="graph-layout-select">
              <span>布局</span>
              <Select
                :model-value="layoutMode"
                @update:model-value="changeLayout"
              >
                <SelectTrigger
                  aria-label="图谱布局"
                  class="graph-layout-select-trigger"
                >
                  <SelectValue placeholder="力导向布局" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="circular">
                      环形布局
                    </SelectItem>
                    <SelectItem value="force">
                      力导向布局
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <Popover v-model:open="filterOpen">
              <PopoverTrigger as-child>
                <Button
                  variant="secondary"
                  :aria-expanded="filterOpen"
                >
                  <AppIcon name="filter" />
                  {{ filterLabel }}
                </Button>
              </PopoverTrigger>
              <PopoverContent class="graph-filter-popover w-[var(--kg-popover-width)]">
                <strong>知识点类型</strong>
                <div
                  v-for="type in nodeTypes"
                  :key="type"
                  class="graph-filter-option"
                >
                  <Checkbox
                    :id="`graph-type-${type}`"
                    :model-value="selectedTypes.includes(type)"
                    :aria-label="`筛选${type}节点`"
                    @update:model-value="toggleType(type)"
                  />
                  <label :for="`graph-type-${type}`">{{ type }}</label>
                </div>
              </PopoverContent>
            </Popover>
            <AppIconButton
              icon="refresh"
              label="刷新图谱"
              :disabled="loading"
              @click="load"
            />
            <AppIconButton
              icon="fullscreen"
              label="全屏查看"
              @click="fullscreen"
            />
            <AppIconButton
              icon="relation"
              :label="showEdgeLabels ? '隐藏关系文字' : '显示关系文字'"
              :variant="showEdgeLabels ? 'primary-outline' : 'secondary'"
              :aria-pressed="showEdgeLabels"
              @click="showEdgeLabels = !showEdgeLabels"
            />
          </div>
          <div class="graph-workspace-body">
            <div class="graph-canvas-shell">
              <p class="graph-mobile-pan-hint">
                横向滑动画布查看完整图谱
              </p>
              <EmptyState
                v-if="!displayGraph.nodes.length"
                icon="relation"
                title="暂无正式图谱"
                description="先完成候选知识审核，正式知识点和关系会显示在这里。"
              >
                <AppActionLink
                  :to="`/courses/${courseId}/extraction`"
                  label="前往抽取审核"
                  icon="extraction"
                >
                  前往抽取审核
                </AppActionLink>
              </EmptyState>
              <template v-else>
                <KnowledgeGraph
                  ref="graphRef"
                  :nodes="displayGraph.nodes"
                  :edges="displayGraph.edges"
                  :show-edge-labels="showEdgeLabels"
                  :highlighted-node-ids="highlighted"
                  :layout-mode="layoutMode"
                  :selected-node-id="selectedNode?.node_id"
                  class="graph-main-canvas"
                  @node-click="openNode"
                />
                <div class="graph-zoom-controls">
                  <AppIconButton
                    icon="zoomIn"
                    label="放大"
                    @click="graphRef?.zoomIn()"
                  />
                  <AppIconButton
                    icon="zoomOut"
                    label="缩小"
                    @click="graphRef?.zoomOut()"
                  />
                  <AppIconButton
                    icon="center"
                    label="居中"
                    @click="graphRef?.fitView()"
                  />
                </div>
                <div
                  v-if="legendOpen"
                  class="graph-legend"
                  aria-label="图谱图例"
                >
                  <div class="graph-legend-group">
                    <strong>节点</strong>
                    <span
                      v-for="item in graphLegend"
                      :key="item.label"
                    ><i :style="{ background: item.color }" />{{ item.label }}</span>
                  </div>
                  <div class="graph-legend-group">
                    <strong>关系</strong>
                    <span
                      v-for="item in graphRelationLegend"
                      :key="item.label"
                    ><i
                      class="graph-legend-line"
                      :style="{ borderTopColor: item.color }"
                    />{{ item.label }}</span>
                  </div>
                  <AppIconButton
                    icon="chevronDown"
                    label="收起图例"
                    variant="ghost"
                    @click="legendOpen = false"
                  />
                </div>
                <AppIconButton
                  v-else
                  class="graph-legend-toggle"
                  icon="list"
                  label="展开图例"
                  variant="secondary"
                  @click="legendOpen = true"
                />
                <div
                  v-if="miniMapOpen"
                  class="graph-mini-map"
                >
                  <div class="graph-mini-map-header">
                    <span><AppIcon
                      name="relation"
                      :size="14"
                    /> 缩略图</span>
                    <AppIconButton
                      icon="x"
                      label="隐藏缩略图"
                      variant="ghost"
                      @click="miniMapOpen = false"
                    />
                  </div>
                  <div
                    class="graph-mini-map-visual"
                    aria-hidden="true"
                    inert
                  >
                    <KnowledgeGraph
                      :nodes="displayGraph.nodes"
                      :edges="displayGraph.edges"
                      layout-mode="circular"
                      appearance="soft"
                      :interactive="false"
                      :accessible-nodes="false"
                      class="graph-mini-map-canvas"
                    />
                  </div>
                </div>
                <AppIconButton
                  v-else
                  class="graph-mini-map-toggle"
                  icon="relation"
                  label="显示缩略图"
                  variant="secondary"
                  @click="miniMapOpen = true"
                />
              </template>
            </div>
            <aside
              v-smooth-corner
              class="graph-node-detail-panel"
              :data-empty="!selectedNode && !selectedNodeDetail && !detailLoading && !detailError ? 'true' : undefined"
              aria-label="节点详情"
            >
              <header class="graph-node-detail-header">
                <div>
                  <h2>{{ selectedNodeDetail?.name || selectedNode?.label || '选择图谱节点' }}</h2>
                </div>
                <AppIcon
                  v-if="selectedNode"
                  name="check"
                  :size="18"
                  aria-hidden="true"
                />
              </header>
              <LoadingState
                v-if="detailLoading"
                label="加载节点详情"
              />
              <ErrorState
                v-else-if="detailError"
                :message="detailError"
                show-retry
                @retry="selectedNode && openNode(selectedNode.node_id)"
              />
              <EmptyState
                v-else-if="!selectedNodeDetail && !selectedNode"
                icon="relation"
                title="选择一个节点"
                description="点击画布节点或使用无障碍节点列表，右侧查看正式节点详情。"
              />
              <div
                v-else
                class="graph-node-sheet"
              >
                <div class="graph-node-sheet-heading">
                  <span class="graph-node-sheet-dot" />
                  <div>
                    <h3>{{ selectedNodeDetail?.name || selectedNode?.label }}</h3>
                    <span>{{ selectedNodeDetail?.type || selectedNode?.type }}</span>
                  </div>
                </div>
                <p>{{ selectedNodeDetail?.description || selectedNode?.description || '该知识点暂无补充说明。' }}</p>
                <dl class="graph-node-sheet-facts">
                  <div><dt>章节</dt><dd>{{ selectedNodeDetail?.chapter || selectedNode?.chapter || '暂未归类' }}</dd></div>
                  <div><dt>关联知识点</dt><dd>{{ selectedRelated.length }}</dd></div>
                </dl>
                <div
                  v-if="selectedRelated.length"
                  class="graph-node-related-list"
                >
                  <strong class="graph-related-heading">关联节点</strong>
                  <AppActionLink
                    v-for="related in selectedRelated.slice(0, uiConfig.graphRelatedNodeLimit)"
                    :key="related.id"
                    :to="`/nodes/${related.id}`"
                    :label="`打开关联知识点 ${related.name}`"
                    icon="next"
                  >
                    {{ related.name }}
                  </AppActionLink>
                </div>
                <AppActionLink
                  v-if="selectedNode"
                  :to="`/nodes/${selectedNode.node_id}`"
                  label="查看完整节点详情"
                  icon="resource"
                >
                  查看完整详情
                </AppActionLink>
              </div>
            </aside>
          </div>
        </section>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
