import {
  DragCanvas,
  DragElement,
  HoverActivate,
  ZoomCanvas,
} from '@antv/g6/esm/behaviors'
import { EdgeEvent, NodeEvent } from '@antv/g6/esm/constants'
import { Line } from '@antv/g6/esm/elements/edges'
import { Circle, Rect } from '@antv/g6/esm/elements/nodes'
import { CircularLayout, ForceLayout } from '@antv/g6/esm/layouts'
import { register } from '@antv/g6/esm/registry/register'
import { Graph } from '@antv/g6/esm/runtime/graph'
import { light } from '@antv/g6/esm/themes'

register('node', 'circle', Circle)
register('node', 'rect', Rect)
register('edge', 'line', Line)
register('behavior', 'drag-canvas', DragCanvas)
register('behavior', 'drag-element', DragElement)
register('behavior', 'hover-activate', HoverActivate)
register('behavior', 'zoom-canvas', ZoomCanvas)
register('layout', 'circular', CircularLayout)
register('layout', 'force', ForceLayout)
register('theme', 'light', light)

export { EdgeEvent, Graph, NodeEvent }
