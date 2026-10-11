import type { GraphEdge, GraphNode } from '../types'

type LayoutGraphNode = GraphNode & { central?: boolean }

export function graphNodePillSize(label: string): [number, number] {
  const charLength = [...label].length
  return [Math.max(96, Math.min(168, charLength * 14 + 36)), 36]
}

export function computeSmartInitialLayout(
  nodes: GraphNode[],
  edges: GraphEdge[],
  cx: number,
  cy: number,
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()
  if (!nodes.length) return positions

  const nodesById = new Map(nodes.map((node) => [node.id, node as LayoutGraphNode]))
  const adjacency = new Map<string, string[]>(nodes.map((node) => [node.id, []]))
  edges.forEach((edge) => {
    adjacency.get(edge.source)?.push(edge.target)
    adjacency.get(edge.target)?.push(edge.source)
  })

  const visited = new Set<string>()
  const components: string[][] = []
  nodes.forEach((node) => {
    if (visited.has(node.id)) return
    const component: string[] = []
    const queue = [node.id]
    visited.add(node.id)
    for (let head = 0; head < queue.length; head += 1) {
      const current = queue[head]!
      component.push(current)
      for (const neighbor of adjacency.get(current) || []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor)
          queue.push(neighbor)
        }
      }
    }
    components.push(component)
  })

  components.sort((a, b) => b.length - a.length)

  const mainComponent = components[0] || []
  const rootId = mainComponent.find((id) => (
    nodesById.get(id)?.central || (adjacency.get(id)?.length || 0) >= 3
  )) || mainComponent[0]
  if (!rootId) return positions

  const levels = new Map<string, number>()
  levels.set(rootId, 0)
  const queue = [rootId]
  const inMain = new Set(mainComponent)
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head]!
    const level = levels.get(current)!
    for (const neighbor of adjacency.get(current) || []) {
      if (inMain.has(neighbor) && !levels.has(neighbor)) {
        levels.set(neighbor, level + 1)
        queue.push(neighbor)
      }
    }
  }

  const byLevel = new Map<number, string[]>()
  mainComponent.forEach((id) => {
    const level = levels.get(id) ?? 1
    if (!byLevel.has(level)) byLevel.set(level, [])
    byLevel.get(level)!.push(id)
  })

  positions.set(rootId, { x: cx, y: cy })

  const radiusPerLevel = [0, 135, 230, 315, 390]
  byLevel.forEach((nodeIds, level) => {
    if (level === 0) return
    const radius = radiusPerLevel[Math.min(level, radiusPerLevel.length - 1)]
    if (radius === undefined) return
    const count = nodeIds.length
    nodeIds.forEach((id, index) => {
      const angle = (2 * Math.PI * index) / count - Math.PI / 2
      positions.set(id, {
        x: cx + radius * Math.cos(angle) * 1.18,
        y: cy + radius * Math.sin(angle) * 0.88,
      })
    })
  })

  let satelliteAngle = Math.PI * 0.42
  for (let componentIndex = 1; componentIndex < components.length; componentIndex += 1) {
    const component = components[componentIndex]!
    const satelliteDistance = 250 + (componentIndex - 1) * 80
    const satelliteCenterX = cx + satelliteDistance * Math.cos(satelliteAngle) * 1.12
    const satelliteCenterY = cy + satelliteDistance * Math.sin(satelliteAngle) * 0.88
    satelliteAngle += 0.65

    component.forEach((id, index) => {
      const angle = (2 * Math.PI * index) / component.length
      const radius = component.length === 1 ? 0 : 50
      positions.set(id, {
        x: satelliteCenterX + radius * Math.cos(angle) * 1.1,
        y: satelliteCenterY + radius * Math.sin(angle) * 0.85,
      })
    })
  }

  return positions
}
