import {
  DragCanvas,
  DragElement,
  HoverActivate,
  ZoomCanvas,
} from '@antv/g6/esm/behaviors'
import { CanvasEvent, EdgeEvent, NodeEvent } from '@antv/g6/esm/constants'
import {
  Cubic,
  CubicHorizontal,
  CubicVertical,
  Line,
  Polyline,
} from '@antv/g6/esm/elements/edges'
import { Circle, Rect } from '@antv/g6/esm/elements/nodes'
import {
  AntVDagreLayout,
  CircularLayout,
  D3ForceLayout,
  ForceLayout,
  RadialLayout,
} from '@antv/g6/esm/layouts'
import { register } from '@antv/g6/esm/registry/register'
import { Graph } from '@antv/g6/esm/runtime/graph'
import { light } from '@antv/g6/esm/themes'
import {
  ArrangeDrawOrder,
  CollapseExpandCombo,
  CollapseExpandNode,
  GetEdgeActualEnds,
  ProcessParallelEdges,
  UpdateRelatedEdge,
} from '@antv/g6/esm/transforms'

register('node', 'circle', Circle)
register('node', 'rect', Rect)
register('edge', 'line', Line)
register('edge', 'cubic', Cubic)
register('edge', 'cubic-horizontal', CubicHorizontal)
register('edge', 'cubic-vertical', CubicVertical)
register('edge', 'polyline', Polyline)
register('behavior', 'drag-canvas', DragCanvas)
register('behavior', 'drag-element', DragElement)
register('behavior', 'hover-activate', HoverActivate)
register('behavior', 'zoom-canvas', ZoomCanvas)
register('layout', 'circular', CircularLayout)
register('layout', 'force', ForceLayout)
register('layout', 'd3-force', D3ForceLayout)
register('layout', 'antv-dagre', AntVDagreLayout)
register('layout', 'radial', RadialLayout)
register('theme', 'light', light)
register('transform', 'update-related-edges', UpdateRelatedEdge)
register('transform', 'collapse-expand-node', CollapseExpandNode)
register('transform', 'collapse-expand-combo', CollapseExpandCombo)
register('transform', 'get-edge-actual-ends', GetEdgeActualEnds)
register('transform', 'arrange-draw-order', ArrangeDrawOrder)
register('transform', 'process-parallel-edges', ProcessParallelEdges)

export { CanvasEvent, EdgeEvent, Graph, NodeEvent }
