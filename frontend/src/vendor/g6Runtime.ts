import {
  DragCanvas,
  DragElement,
  HoverActivate,
  ZoomCanvas,
} from '@antv/g6/esm/behaviors'
import { CanvasEvent, EdgeEvent, NodeEvent } from '@antv/g6/esm/constants'
import {
  CubicHorizontal,
  CubicVertical,
  Line,
} from '@antv/g6/esm/elements/edges'
import { Rect } from '@antv/g6/esm/elements/nodes'
import { register } from '@antv/g6/esm/registry/register'
import { Graph } from '@antv/g6/esm/runtime/graph'
import { BaseTransform } from '@antv/g6/esm/transforms/base-transform'
import type { DrawData } from '@antv/g6/esm/transforms/types'
import { light } from '@antv/g6/esm/themes'

register('node', 'rect', Rect)
register('edge', 'line', Line)
register('edge', 'cubic-horizontal', CubicHorizontal)
register('edge', 'cubic-vertical', CubicVertical)
register('behavior', 'drag-canvas', DragCanvas)
register('behavior', 'drag-element', DragElement)
register('behavior', 'hover-activate', HoverActivate)
register('behavior', 'zoom-canvas', ZoomCanvas)
register('theme', 'light', light)

export type G6LayoutType = 'antv-dagre' | 'circular' | 'd3-force' | 'radial'

const layoutRegistrationRequests = new Map<G6LayoutType | null, Promise<void>>()
let requiredTransformsRegistrationRequest: Promise<void> | null = null

class DirectKnowledgeGraphEdgeEnds extends BaseTransform {
  override beforeDraw(data: DrawData) {
    // This graph contains direct node-to-node relations and does not use G6 combos.
    const edges = [...data.add.edges.values(), ...data.update.edges.values()]
    edges.forEach((edge) => {
      edge.style = {
        ...edge.style,
        sourceNode: edge.source,
        targetNode: edge.target,
      }
    })
    return data
  }
}

function ensureG6RequiredTransformsRegistered() {
  if (requiredTransformsRegistrationRequest) return requiredTransformsRegistrationRequest

  const request = Promise.all([
    import('@antv/g6/esm/transforms/arrange-draw-order'),
    import('@antv/g6/esm/transforms/collapse-expand-combo'),
    import('@antv/g6/esm/transforms/collapse-expand-node'),
    import('@antv/g6/esm/transforms/update-related-edge'),
  ]).then(([arrange, collapseCombo, collapseNode, relatedEdges]) => {
    register('transform', 'update-related-edges', relatedEdges.UpdateRelatedEdge)
    register('transform', 'collapse-expand-node', collapseNode.CollapseExpandNode)
    register('transform', 'collapse-expand-combo', collapseCombo.CollapseExpandCombo)
    register('transform', 'get-edge-actual-ends', DirectKnowledgeGraphEdgeEnds)
    register('transform', 'arrange-draw-order', arrange.ArrangeDrawOrder)
  })
  const trackedRequest = request.catch((error: unknown) => {
    requiredTransformsRegistrationRequest = null
    throw error
  })
  requiredTransformsRegistrationRequest = trackedRequest
  return trackedRequest
}

export function ensureG6LayoutRegistered(layoutType: G6LayoutType | null) {
  const existingRequest = layoutRegistrationRequests.get(layoutType)
  if (existingRequest) return existingRequest

  const request = (async () => {
    await ensureG6RequiredTransformsRegistered()
    if (!layoutType) return

    switch (layoutType) {
      case 'antv-dagre': {
        const { AntVDagreLayout } = await import('@antv/layout/lib/algorithm/antv-dagre/index.js')
        register('layout', layoutType, AntVDagreLayout)
        break
      }
      case 'circular': {
        const { CircularLayout } = await import('@antv/layout/lib/algorithm/circular/index.js')
        register('layout', layoutType, CircularLayout)
        break
      }
      case 'd3-force': {
        const { D3ForceLayout } = await import('@antv/layout/lib/algorithm/d3-force/index.js')
        register('layout', layoutType, D3ForceLayout)
        break
      }
      case 'radial': {
        const { RadialLayout } = await import('@antv/layout/lib/algorithm/radial/index.js')
        register('layout', layoutType, RadialLayout)
        break
      }
    }
  })()
  const trackedRequest = request.catch((error: unknown) => {
    layoutRegistrationRequests.delete(layoutType)
    throw error
  })
  layoutRegistrationRequests.set(layoutType, trackedRequest)
  return trackedRequest
}

export { CanvasEvent, EdgeEvent, Graph, NodeEvent }
