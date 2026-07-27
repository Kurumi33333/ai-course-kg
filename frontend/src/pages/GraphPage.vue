<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import CourseWorkflowNav from '../components/course/CourseWorkflowNav.vue'
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppIconButton from '../components/primitives/AppIconButton.vue'
import AppPopover from '../components/primitives/AppPopover.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { graphPalette } from '../design/tokens'
import { useCourseStore } from '../stores/course.store'
import type { GraphResponse } from '../types'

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
const layoutMode = ref<'circular' | 'force'>('circular')
const selectedTypes = ref<string[]>([])
const courseId = computed(() => Number(route.params.courseId))
const currentCourse = computed(() => courseStore.currentCourse)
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
const nodeTypes = computed(() => graphLegend.map((item) => item.label))
const highlighted = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  if (!keyword) return []
  return graph.value.nodes.filter((node) => `${node.label} ${node.type} ${node.chapter || ''}`.toLowerCase().includes(keyword)).map((node) => node.node_id)
})

const displayGraph = computed<GraphResponse>(() => {
  const nodes = selectedTypes.value.length
    ? graph.value.nodes.filter((node) => selectedTypes.value.includes(node.type))
    : graph.value.nodes
  const nodeIds = new Set(nodes.map((node) => node.id))
  const edges = graph.value.edges.filter((edge) => (
    nodeIds.has(edge.source) && nodeIds.has(edge.target)
  ))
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

function openNode(nodeId: number) {
  router.push(`/nodes/${nodeId}`)
}

watch(() => route.params.courseId, load)
onMounted(load)
</script>

<template>
  <AppLayout hide-top-search>
    <MotionPage>
      <PageContainer class="graph-page-container">
        <header class="graph-page-hero">
          <div class="graph-page-heading">
            <span class="dashboard-eyebrow"><AppIcon
              name="relation"
              :size="15"
            /> 知识空间</span>
            <h1>{{ currentCourse?.name || '知识图谱' }}</h1>
            <p>探索课程概念、算法与关系，拖动、缩放或搜索定位知识点。</p>
          </div>
          <div
            class="graph-page-summary"
            aria-label="图谱概览"
          >
            <span><strong>{{ graphSummary.nodes }}</strong><small>知识点</small></span>
            <span><strong>{{ graphSummary.relations }}</strong><small>知识关系</small></span>
          </div>
        </header>
        <CourseWorkflowNav
          :course-id="courseId"
          active="graph"
          :resource-count="currentCourse?.resource_count || 0"
          :node-count="currentCourse?.node_count || 0"
        />
        <ErrorState
          v-if="error"
          class="mb-4"
          :message="error"
        />
        <LoadingState
          v-if="loading"
          label="加载图谱"
        />
        <section
          v-else
          ref="graphShell"
          class="graph-workspace"
        >
          <div class="graph-command-bar">
            <label class="graph-course-select">
              <AppIcon name="book" />
              <span><small>当前课程</small><select
                :value="courseId"
                aria-label="当前课程"
                @change="changeCourse"
              ><option
                v-for="course in courseStore.courses"
                :key="course.id"
                :value="course.id"
              >{{ course.name }}</option></select></span>
              <AppIcon
                name="chevronDown"
                :size="16"
              />
            </label>
            <label class="graph-search">
              <AppIcon name="search" />
              <input
                v-model="query"
                placeholder="搜索知识点、概念、算法..."
              >
              <small v-if="query">{{ highlighted.length }} 项</small>
            </label>
            <label class="graph-layout-select">
              <span>布局</span>
              <select
                v-model="layoutMode"
                aria-label="图谱布局"
              >
                <option value="circular">环形布局</option>
                <option value="force">力导布局</option>
              </select>
              <AppIcon
                name="chevronDown"
                :size="14"
              />
            </label>
            <AppPopover
              v-model:open="filterOpen"
              icon="filter"
              :label="filterLabel"
            >
              <strong>知识点类型</strong>
              <label
                v-for="type in nodeTypes"
                :key="type"
              >
                <input
                  type="checkbox"
                  :checked="selectedTypes.includes(type)"
                  @change="toggleType(type)"
                >
                <span>{{ type }}</span>
              </label>
            </AppPopover>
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
          </div>
          <div class="graph-canvas-shell">
            <EmptyState
              v-if="!displayGraph.nodes.length"
              title="暂无正式图谱"
              description="先完成候选知识审核，正式知识点和关系会显示在这里。"
            >
              <AppActionLink
                :to="`/courses/${courseId}#extraction`"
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
                :highlighted-node-ids="highlighted"
                :layout-mode="layoutMode"
                class="graph-main-canvas"
                @node-click="openNode"
              />
              <div class="graph-zoom-controls">
                <AppIconButton
                  icon="zoomIn"
                  label="放大"
                  @click="graphRef?.zoomIn()"
                /><AppIconButton
                  icon="zoomOut"
                  label="缩小"
                  @click="graphRef?.zoomOut()"
                /><AppIconButton
                  icon="center"
                  label="居中"
                  @click="graphRef?.fitView()"
                />
              </div>
              <div class="graph-legend">
                <span
                  v-for="item in graphLegend"
                  :key="item.label"
                ><i :style="{ background: item.color }" />{{ item.label }}</span>
              </div>
              <div class="graph-mini-map">
                <KnowledgeGraph
                  :nodes="displayGraph.nodes"
                  :edges="displayGraph.edges"
                  layout-mode="circular"
                  appearance="soft"
                  class="graph-mini-map-canvas"
                />
              </div>
            </template>
          </div>
        </section>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
