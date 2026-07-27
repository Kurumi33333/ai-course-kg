import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import { graphDesign, graphPalette } from '../design/tokens'
import { useCourseStore } from '../stores/course.store'
import type { GraphNode, GraphResponse, SearchResult } from '../types'

type SearchPreviewNode = GraphNode & {
  x: number
  y: number
  color: string
  size: [number, number]
  central?: boolean
}

const DEFAULT_TYPE = '全部'
const searchSuggestions = ['机器学习', '神经网络', '深度学习']

function previewNodeColor(type: string) {
  if (type === '算法') return graphPalette.softBlue
  if (type === '模型') return graphPalette.softPurple
  if (type === '应用') return graphPalette.neuralSoft
  if (type === '章节') return graphPalette.mutedNode
  return graphPalette.softGreen
}

export function useKnowledgeSearch() {
  const route = useRoute()
  const router = useRouter()
  const courseStore = useCourseStore()
  const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
  const loading = ref(false)
  const error = ref('')
  const searched = ref(false)
  const results = ref<SearchResult[]>([])
  const graph = ref<GraphResponse>({ nodes: [], edges: [] })
  const activeType = ref(DEFAULT_TYPE)
  const selectedCourseId = ref<number | null>(null)
  const showGraph = ref(false)

  const currentCourse = computed(() => (
    courseStore.courses.find((course) => course.id === selectedCourseId.value)
    || [...courseStore.courses].sort(
      (left, right) => right.node_count - left.node_count || left.id - right.id,
    )[0]
    || null
  ))
  const nodeMap = computed(() => new Map(
    graph.value.nodes.map((node) => [node.node_id, node]),
  ))
  const typeTabs = computed(() => {
    const counts = new Map<string, number>()
    for (const result of results.value) {
      counts.set(result.type, (counts.get(result.type) || 0) + 1)
    }
    return [
      { label: DEFAULT_TYPE, count: results.value.length },
      ...Array.from(counts, ([label, count]) => ({ label, count })),
    ]
  })
  const visibleResults = computed(() => (
    activeType.value === DEFAULT_TYPE
      ? results.value
      : results.value.filter((result) => result.type === activeType.value)
  ))
  const miniGraph = computed<GraphResponse>(() => {
    const seedIds = new Set(
      visibleResults.value.map((result) => `node-${result.node_id}`),
    )
    if (!seedIds.size) return { nodes: [], edges: [] }

    const selectedIds = new Set(seedIds)
    for (const edge of graph.value.edges) {
      if (seedIds.has(edge.source) || seedIds.has(edge.target)) {
        selectedIds.add(edge.source)
        selectedIds.add(edge.target)
      }
      if (selectedIds.size >= graphDesign.searchPreviewMaxNodes) break
    }

    const selectedNodes = graph.value.nodes
      .filter((node) => selectedIds.has(node.id))
      .sort((left, right) => Number(seedIds.has(right.id)) - Number(seedIds.has(left.id)))
      .slice(0, graphDesign.searchPreviewMaxNodes)
    const nodes: SearchPreviewNode[] = selectedNodes.map((node, index) => {
      const position = graphDesign.searchPreviewPositions[index]
      const central = seedIds.has(node.id)
      return {
        ...node,
        x: position[0],
        y: position[1],
        color: central ? graphPalette.central : previewNodeColor(node.type),
        size: [
          ...(central
            ? graphDesign.searchPreviewPrimarySize
            : graphDesign.searchPreviewRelatedSize),
        ],
        central,
      }
    })
    const finalIds = new Set(nodes.map((node) => node.id))
    const edges = graph.value.edges
      .filter((edge) => (
        finalIds.has(edge.source)
        && finalIds.has(edge.target)
        && (seedIds.has(edge.source) || seedIds.has(edge.target))
      ))
      .slice(0, graphDesign.searchPreviewMaxEdges)
    return { nodes, edges }
  })

  async function ensureContext() {
    if (!courseStore.courses.length) await courseStore.loadCourses()
    if (!selectedCourseId.value && currentCourse.value) {
      selectedCourseId.value = currentCourse.value.id
    }
    if (currentCourse.value) {
      graph.value = await graphApi.graph(currentCourse.value.id)
    }
  }

  async function search() {
    const keyword = query.value.trim()
    searched.value = true
    results.value = []
    activeType.value = DEFAULT_TYPE
    showGraph.value = false
    error.value = ''
    if (!keyword) return

    loading.value = true
    try {
      await ensureContext()
      if (currentCourse.value) {
        results.value = await graphApi.search(currentCourse.value.id, keyword)
        await router.replace({ path: '/search', query: { q: keyword } })
      }
    } catch (caught) {
      error.value = errorText(caught)
    } finally {
      loading.value = false
    }
  }

  async function changeCourseScope() {
    graph.value = { nodes: [], edges: [] }
    await ensureContext()
    if (query.value.trim()) await search()
  }

  async function applySuggestion(value: string) {
    query.value = value
    await search()
  }

  function openGraph() {
    void router.push(currentCourse.value ? `/courses/${currentCourse.value.id}/graph` : '/courses')
  }

  function openNode(nodeId: number) {
    void router.push(`/nodes/${nodeId}`)
  }

  onMounted(async () => {
    await ensureContext()
    if (query.value.trim()) await search()
  })

  return {
    activeType,
    applySuggestion,
    changeCourseScope,
    courseStore,
    currentCourse,
    error,
    loading,
    miniGraph,
    nodeMap,
    openGraph,
    openNode,
    query,
    results,
    searched,
    search,
    searchSuggestions,
    selectedCourseId,
    showGraph,
    typeTabs,
    visibleResults,
  }
}
