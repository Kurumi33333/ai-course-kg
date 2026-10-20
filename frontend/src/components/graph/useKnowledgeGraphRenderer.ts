import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { readMotionSeconds } from '../../design/motion'
import { graphDesign } from '../../design/tokens'
import { useReducedMotion } from '../../design/useReducedMotion'
import {
  ensureG6LayoutRegistered,
  Graph,
} from '../../vendor/g6Runtime'
import {
  createKnowledgeGraphConfig,
  getGraphLayoutType,
  shouldCapAutomaticZoom,
} from './graphConfig'
import { useKnowledgeGraphInteractions } from './useKnowledgeGraphInteractions'
import type { KnowledgeGraphRendererEvents, KnowledgeGraphRendererProps } from './graphTypes'

function readCssNumber(style: CSSStyleDeclaration, token: string) {
  const value = Number.parseFloat(style.getPropertyValue(token))
  return Number.isFinite(value) ? value : undefined
}

function viewportAnimation(reduced: boolean, durationToken = '--motion-duration-standard') {
  return reduced ? false : {
    duration: readMotionSeconds(durationToken) * 1000,
    easing: getComputedStyle(document.documentElement).getPropertyValue('--motion-ease-out').trim(),
  }
}

// Sparse graphs may magnify to fill the canvas, but never beyond this.
const AUTO_ZOOM_CAP = 1.5

async function fitGraphView(instance: Graph | null, capZoom = false, reduced = false, animate = true) {
  if (!instance) return
  const animation = animate ? viewportAnimation(reduced) : false
  try {
    await instance.fitView(undefined, animation)
    if (instance.destroyed) return
    if (
      capZoom
      && typeof instance.getZoom === 'function'
      && typeof instance.zoomTo === 'function'
      && instance.getZoom() > AUTO_ZOOM_CAP
    ) {
      await instance.zoomTo(AUTO_ZOOM_CAP, animation)
      if (instance.destroyed) return
    }
    await instance.fitCenter(animation)
  } catch (error) {
    if (!instance.destroyed) throw error
  }
}

export function useKnowledgeGraphRenderer(
  props: KnowledgeGraphRendererProps,
  isDark: Ref<boolean>,
  container: Ref<HTMLDivElement | null>,
  events: KnowledgeGraphRendererEvents,
) {
  const reducedMotion = useReducedMotion()

  const showZoomHint = ref(false)
  const renderLoading = ref(true)
  const renderError = ref('')
  let zoomHintTimer: ReturnType<typeof setTimeout> | null = null
  let graph: Graph | null = null
  let graphReady = false
  let renderVersion = 0
  let resizeObserver: ResizeObserver | null = null
  let resizeFrame: number | null = null

  function failGraphRender(instance: Graph) {
    if (graph !== instance || instance.destroyed) return

    graphReady = false
    instance.destroy()
    graph = null
    renderLoading.value = false
    renderError.value = '图谱暂时无法显示，请重试。'
  }

  function observeGraphTask(task: Promise<unknown>, instance = graph) {
    void task.catch(() => {
      if (instance) failGraphRender(instance)
    })
  }

  const interactions = useKnowledgeGraphInteractions({
    props,
    isDark,
    getGraph: () => graph,
    isGraphReady: () => graphReady,
    observeGraphTask: (task, instance) => observeGraphTask(task, instance),
    events,
  })

  function onWheel(event: WheelEvent) {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault()
    } else if (props.interactive) {
      showZoomHint.value = true
      if (zoomHintTimer) clearTimeout(zoomHintTimer)
      zoomHintTimer = setTimeout(() => {
        showZoomHint.value = false
      }, 1500)
    }
  }

  function removeCanvasTabStops() {
    container.value?.querySelectorAll<HTMLElement>('[tabindex]').forEach((element) => {
      if (!element.closest('.knowledge-graph-accessible-list')) element.removeAttribute('tabindex')
    })
  }

  async function renderGraph() {
    const version = ++renderVersion
    let localGraph: Graph | null = null
    renderError.value = ''
    if (!graph) renderLoading.value = true

    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      if (!container.value || !container.value.isConnected || version !== renderVersion) return
      const layoutType = getGraphLayoutType(props.layoutMode)
      await ensureG6LayoutRegistered(layoutType)
      if (!container.value || !container.value.isConnected || version !== renderVersion) return

      graph?.destroy()
      graph = null
      graphReady = false
      renderLoading.value = true
      interactions.resetHoveredEdge()
      const computedStyles = getComputedStyle(container.value)
      const config = createKnowledgeGraphConfig({
        ...props,
        container: container.value,
        isDarkTheme: isDark.value,
        viewportWidth: container.value.clientWidth,
        viewportHeight: container.value.clientHeight,
        fontFamily: computedStyles.getPropertyValue('--swiss-font-text').trim() || 'sans-serif',
        edgeStroke: computedStyles.getPropertyValue('--kg-graph-edge-stroke').trim(),
        edgeLabelColor: computedStyles.getPropertyValue('--kg-graph-edge-label-color').trim(),
        edgeLabelSize: readCssNumber(computedStyles, '--kg-graph-edge-label-size'),
        edgeWidth: readCssNumber(computedStyles, '--kg-graph-edge-width'),
        edgeOpacity: readCssNumber(computedStyles, '--kg-graph-edge-opacity'),
        dagRankGap: readCssNumber(computedStyles, '--kg-graph-dag-rank-gap'),
      })
      const capAutomaticZoom = shouldCapAutomaticZoom(props.layoutMode, props.appearance)
      localGraph = new Graph(config)
      graph = localGraph
      await localGraph.render()
      if (version !== renderVersion) {
        localGraph.destroy()
        return
      }
      // The first render has no previous camera state to transition from. Place
      // the new graph immediately, while keeping animations for user actions.
      await fitGraphView(localGraph, capAutomaticZoom, reducedMotion.value, false)
      if (version !== renderVersion) {
        localGraph.destroy()
        return
      }
      graphReady = true
      interactions.updateGraphNodeState()
      if (props.appearance === 'cluster') await localGraph.translateBy([0, graphDesign.clusterViewportOffsetY], false)
      if (version !== renderVersion) {
        localGraph.destroy()
        return
      }
      removeCanvasTabStops()
      interactions.bindEvents(localGraph)
      renderLoading.value = false
    } catch {
      if (version !== renderVersion) return
      if (localGraph && !localGraph.destroyed) localGraph.destroy()
      if (graph === localGraph) graph = null
      graphReady = false
      renderLoading.value = false
      renderError.value = '图谱暂时无法显示，请重试。'
    }
  }

  function retryRender() {
    void renderGraph()
  }

  function zoomIn() {
    if (graph) observeGraphTask(graph.zoomBy(1.16, viewportAnimation(reducedMotion.value)))
  }

  function zoomOut() {
    if (graph) observeGraphTask(graph.zoomBy(0.86, viewportAnimation(reducedMotion.value)))
  }

  function fitView() {
    if (graph) {
      observeGraphTask(fitGraphView(
        graph,
        props.layoutMode !== 'preset' && (!props.appearance || props.appearance === 'default'),
        reducedMotion.value,
      ))
    }
  }

  function focusNode(nodeId: number) {
    if (!graph) return
    const id = `node-${nodeId}`
    observeGraphTask(graph.focusElement(id, viewportAnimation(reducedMotion.value, '--motion-duration-slow')))
  }

  watch(() => [
    props.nodes,
    props.edges,
    props.layoutMode,
    props.appearance,
    isDark.value,
  ], () => {
    void renderGraph()
  }, { deep: true })

  watch(() => [props.highlightedNodeIds, props.selectedNodeId], interactions.updateGraphNodeState, { deep: true })

  onMounted(() => {
    if (typeof ResizeObserver !== 'undefined' && container.value) {
      resizeObserver = new ResizeObserver(() => {
        if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
        resizeFrame = requestAnimationFrame(() => {
          resizeFrame = null
          if (graph && container.value) {
            const width = container.value.clientWidth
            const height = container.value.clientHeight
            if (width > 0 && height > 0) {
              graph.setSize(width, height)
              observeGraphTask(fitGraphView(
                graph,
                props.layoutMode !== 'preset' && (!props.appearance || props.appearance === 'default'),
                reducedMotion.value,
              ), graph)
              return
            }
          }
          void renderGraph()
        })
      })
      resizeObserver.observe(container.value)
    }
    container.value?.addEventListener('wheel', onWheel, { passive: false })
    void renderGraph()
  })

  onBeforeUnmount(() => {
    renderVersion += 1
    if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
    resizeFrame = null
    resizeObserver?.disconnect()
    resizeObserver = null
    container.value?.removeEventListener('wheel', onWheel)
    if (zoomHintTimer) {
      clearTimeout(zoomHintTimer)
      zoomHintTimer = null
    }
    graph?.destroy()
    graph = null
    graphReady = false
  })

  return {
    showZoomHint,
    renderLoading,
    renderError,
    retryRender,
    zoomIn,
    zoomOut,
    fitView,
    focusNode,
  }
}
