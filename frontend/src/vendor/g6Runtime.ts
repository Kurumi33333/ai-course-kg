import {
  DragCanvas,
  DragElement,
  HoverActivate,
  ZoomCanvas,
} from '@antv/g6/esm/behaviors'
import { CanvasEvent, EdgeEvent, NodeEvent } from '@antv/g6/esm/constants'
import {
  CubicVertical,
  Line,
} from '@antv/g6/esm/elements/edges'
import { Rect } from '@antv/g6/esm/elements/nodes'
import { register } from '@antv/g6/esm/registry/register'
import { Graph } from '@antv/g6/esm/runtime/graph'
import { light } from '@antv/g6/esm/themes'

register('node', 'rect', Rect)
register('edge', 'line', Line)
register('edge', 'cubic-vertical', CubicVertical)
register('behavior', 'drag-canvas', DragCanvas)
register('behavior', 'drag-element', DragElement)
register('behavior', 'hover-activate', HoverActivate)
register('behavior', 'zoom-canvas', ZoomCanvas)
register('theme', 'light', light)

export type G6LayoutType = 'antv-dagre' | 'circular' | 'd3-force' | 'radial'

const layoutRegistrationRequests = new Map<G6LayoutType, Promise<void>>()

export function ensureG6LayoutRegistered(layoutType: G6LayoutType) {
  const existingRequest = layoutRegistrationRequests.get(layoutType)
  if (existingRequest) return existingRequest

  const request = (async () => {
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
