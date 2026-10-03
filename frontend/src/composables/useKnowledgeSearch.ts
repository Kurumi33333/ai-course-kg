import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import { graphDesign, graphPalette, uiConfig } from '../design/tokens'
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
const SEARCH_DEBOUNCE_MS = 300

type KnowledgeSearchOptions = {
  syncRoute?: boolean
  includeGraph?: boolean
  initialCourseId?: number | null
}

function previewNodeColor(type: string) {
  if (type === '算法') return graphPalette.softBlue
  if (type === '模型') return graphPalette.softPurple
  if (type === '应用') return graphPalette.neuralSoft
  if (type === '章节') return graphPalette.mutedNode
  return graphPalette.softGreen
}

function readRecentSearches() {
  try {
    const stored = JSON.parse(localStorage.getItem('kg_recent_searches') || '[]')
    return Array.isArray(stored) ? stored.filter((value): value is string => typeof value === 'string') : []
  } catch {
    return []
  }
}

export function useKnowledgeSearch(options: KnowledgeSearchOptions = {}) {
  const route = useRoute()
  const router = useRouter()
  const courseStore = useCourseStore()
  const syncRoute = options.syncRoute ?? true
  const includeGraph = options.includeGraph ?? true
  const query = ref(syncRoute && typeof route.query.q === 'string' ? route.query.q : '')
  const loading = ref(false)
  const error = ref('')
  const searched = ref(false)
  const results = ref<SearchResult[]>([])
  const graph = ref<GraphResponse>({ nodes: [], edges: [] })
  const activeType = ref(DEFAULT_TYPE)
  const selectedCourseId = ref<number | null>(options.initialCourseId ?? null)
  const showGraph = ref(false)
  const recentSearches = ref(readRecentSearches())
  const lastSearchedQuery = ref('')
  let requestVersion = 0
  let activeSearchKey = ''
  let activeSearchPromise: Promise<void> | null = null
  let activeSearchController: AbortController | null = null
  let ensureCoursesController: AbortController | null = null
  let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null
  let disposed = false

  const currentCourse = computed(() => (
    courseStore.courses.find((course) => course.id === selectedCourseId.value)
    || courseStore.currentCourse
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
    for (const result of results.value) counts.set(result.type, (counts.get(result.type) || 0) + 1)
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
    const seedIds = new Set(visibleResults.value.map((result) => `node-${result.node_id}`))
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
        size: [...(central ? graphDesign.searchPreviewPrimarySize : graphDesign.searchPreviewRelatedSize)],
        central,
      }
    })
    const finalIds = new Set(nodes.map((node) => node.id))
    const edges = graph.value.edges
      .filter((edge) => finalIds.has(edge.source) && finalIds.has(edge.target))
      .slice(0, graphDesign.searchPreviewMaxEdges)
    return { nodes, edges }
  })
  const searchSuggestions = computed(() => recentSearches.value.slice(0, uiConfig.recentSearchLimit))

  async function ensureCourses(signal?: AbortSignal) {
    if (courseStore.courseTotal === 0 || courseStore.courses.length < courseStore.courseTotal) {
      await courseStore.loadAllCourses(signal ? { signal } : {})
    }
    if (disposed || signal?.aborted) return
    if (!selectedCourseId.value && currentCourse.value) selectedCourseId.value = currentCourse.value.id
  }

  function invalidateActiveSearch() {
    requestVersion += 1
    activeSearchController?.abort()
    activeSearchController = null
    activeSearchKey = ''
    activeSearchPromise = null
  }

  function isActiveSearch(version: number, controller: AbortController) {
    return !disposed
      && version === requestVersion
      && activeSearchController === controller
      && !controller.signal.aborted
  }

  function persistRecentSearch(keyword: string) {
    recentSearches.value = [keyword, ...recentSearches.value.filter((item) => item !== keyword)]
      .slice(0, uiConfig.recentSearchLimit)
    localStorage.setItem('kg_recent_searches', JSON.stringify(recentSearches.value))
  }

  function clearRecentSearches() {
    recentSearches.value = []
    localStorage.removeItem('kg_recent_searches')
  }

  function clearSearchDebounce() {
    if (searchDebounceTimer !== null) clearTimeout(searchDebounceTimer)
    searchDebounceTimer = null
  }

  async function search() {
    clearSearchDebounce()
    if (disposed) return
    const keyword = query.value.trim()
    error.value = ''
    if (!keyword) {
      invalidateActiveSearch()
      results.value = []
      graph.value = { nodes: [], edges: [] }
      activeType.value = DEFAULT_TYPE
      showGraph.value = false
      searched.value = false
      loading.value = false
      if (syncRoute && route.query.q !== undefined) {
        await router.replace({ path: '/search', query: { ...route.query, q: undefined } })
      }
      return
    }

    searched.value = true
    const key = `${currentCourse.value?.id ?? 'none'}:${keyword}`
    if (activeSearchKey === key && activeSearchPromise) {
      await activeSearchPromise
      return
    }

    activeSearchController?.abort()
    const controller = new AbortController()
    const version = ++requestVersion
    activeSearchKey = key
    activeSearchController = controller
    results.value = []
    graph.value = { nodes: [], edges: [] }
    activeType.value = DEFAULT_TYPE
    showGraph.value = false
    loading.value = true

    const request = (async () => {
      try {
        await ensureCourses(controller.signal)
        if (!isActiveSearch(version, controller)) return
        const course = currentCourse.value
        activeSearchKey = `${course?.id ?? 'none'}:${keyword}`
        if (course) {
          const apiResults = await graphApi.search(course.id, keyword, { signal: controller.signal })
          if (!isActiveSearch(version, controller)) return
          results.value = apiResults
          if (includeGraph && apiResults.length) {
            graph.value = await graphApi.graph(course.id, { signal: controller.signal })
            if (!isActiveSearch(version, controller)) return
          }
        }
        if (!isActiveSearch(version, controller)) return
        showGraph.value = Boolean(results.value.length)
        persistRecentSearch(keyword)
        lastSearchedQuery.value = keyword
        if (!isActiveSearch(version, controller)) return
        if (syncRoute) {
          await router.replace({ path: '/search', query: { ...route.query, q: keyword } })
        }
      } catch (caught) {
        if (isActiveSearch(version, controller)) error.value = errorText(caught)
      } finally {
        if (isActiveSearch(version, controller)) {
          loading.value = false
          activeSearchController = null
          activeSearchKey = ''
          activeSearchPromise = null
        }
      }
    })()
    activeSearchPromise = request
    await request
  }

  watch(query, (value) => {
    clearSearchDebounce()
    const keyword = value.trim()
    if (!keyword) {
      void search()
      return
    }

    invalidateActiveSearch()
    error.value = ''
    loading.value = true
    searchDebounceTimer = setTimeout(() => {
      searchDebounceTimer = null
      void search()
    }, SEARCH_DEBOUNCE_MS)
  }, { flush: 'sync' })

  async function changeCourseScope() {
    graph.value = { nodes: [], edges: [] }
    if (query.value.trim()) await search()
    else searched.value = false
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
    const controller = new AbortController()
    ensureCoursesController = controller
    try {
      await ensureCourses(controller.signal)
      if (!disposed && !controller.signal.aborted && query.value.trim()) await search()
    } catch (caught) {
      if (!disposed && !controller.signal.aborted) error.value = errorText(caught)
    } finally {
      if (ensureCoursesController === controller) ensureCoursesController = null
    }
  })

  if (syncRoute) {
    watch(() => route.query.q, async (value, previous) => {
      if (disposed) return
      if (typeof value !== 'string') {
        query.value = ''
        clearSearchDebounce()
        invalidateActiveSearch()
        results.value = []
        graph.value = { nodes: [], edges: [] }
        activeType.value = DEFAULT_TYPE
        error.value = ''
        loading.value = false
        searched.value = false
        lastSearchedQuery.value = ''
        return
      }
      if (value === previous || value === lastSearchedQuery.value) return
      query.value = value
      await search()
    })
  }

  onBeforeUnmount(() => {
    disposed = true
    clearSearchDebounce()
    invalidateActiveSearch()
    ensureCoursesController?.abort()
    ensureCoursesController = null
  })

  return {
    activeType,
    applySuggestion,
    changeCourseScope,
    clearRecentSearches,
    courseStore,
    currentCourse,
    error,
    loading,
    miniGraph,
    nodeMap,
    openGraph,
    openNode,
    query,
    recentSearches,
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
