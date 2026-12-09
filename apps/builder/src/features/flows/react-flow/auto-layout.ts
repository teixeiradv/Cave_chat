/**
 * DarkChat "Organizar": lays a flow out left-to-right in layers.
 *
 * Each connected group starts at its root (the start node first, then nodes
 * nothing points to), every node goes one column after the earliest node that
 * reaches it, and inside a column nodes sit near the average height of the
 * nodes that point to them, pushed down just enough not to overlap. Groups are
 * stacked one under the other. Pure so it can be tested without React Flow.
 */

export type LayoutNode = {
  id: string
  width: number
  height: number
  /** Current position, used only to keep the user's order as a tie-breaker. */
  x: number
  y: number
}

export type LayoutEdge = { source: string; target: string }

export const LAYOUT_COLUMN_GAP = 140
export const LAYOUT_ROW_GAP = 48
export const LAYOUT_GROUP_GAP = 160

export function computeAutoLayout(props: {
  nodes: LayoutNode[]
  edges: LayoutEdge[]
  startNodeId?: string
}): Map<string, { x: number; y: number }> {
  const { nodes, edges, startNodeId } = props
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const outgoing = new Map<string, string[]>()
  const incoming = new Map<string, string[]>()
  for (const edge of edges) {
    if (!(byId.has(edge.source) && byId.has(edge.target))) {
      continue
    }
    if (edge.source === edge.target) {
      continue
    }
    outgoing.set(edge.source, [
      ...(outgoing.get(edge.source) ?? []),
      edge.target,
    ])
    incoming.set(edge.target, [
      ...(incoming.get(edge.target) ?? []),
      edge.source,
    ])
  }

  const byReadingOrder = (a: LayoutNode, b: LayoutNode) =>
    a.y - b.y || a.x - b.x
  const roots = [
    ...nodes.filter((node) => node.id === startNodeId),
    ...nodes
      .filter(
        (node) =>
          node.id !== startNodeId && (incoming.get(node.id)?.length ?? 0) === 0,
      )
      .sort(byReadingOrder),
  ]
  // Cycles with no entry point: fall back to every remaining node in order.
  const fallbackRoots = [...nodes].sort(byReadingOrder)

  const positions = new Map<string, { x: number; y: number }>()
  const visited = new Set<string>()
  const columnWidth =
    Math.max(300, ...nodes.map((node) => node.width)) + LAYOUT_COLUMN_GAP
  let groupTop = 0

  for (const root of [...roots, ...fallbackRoots]) {
    if (visited.has(root.id)) {
      continue
    }
    // Breadth-first: the column is the shortest distance from the root.
    const columns: string[][] = []
    const queue: { id: string; depth: number }[] = [{ id: root.id, depth: 0 }]
    visited.add(root.id)
    while (queue.length > 0) {
      const current = queue.shift() as { id: string; depth: number }
      columns[current.depth] = [...(columns[current.depth] ?? []), current.id]
      for (const next of outgoing.get(current.id) ?? []) {
        if (!visited.has(next)) {
          visited.add(next)
          queue.push({ id: next, depth: current.depth + 1 })
        }
      }
    }

    let groupBottom = groupTop
    columns.forEach((column, depth) => {
      const desired = column.map((id, index) => {
        const placedParents = (incoming.get(id) ?? [])
          .map((parent) => positions.get(parent))
          .filter((position) => position !== undefined)
        const center =
          placedParents.length > 0
            ? placedParents.reduce((sum, position) => sum + position.y, 0) /
              placedParents.length
            : groupTop
        return { id, center, index }
      })
      desired.sort((a, b) => a.center - b.center || a.index - b.index)

      let cursor = groupTop
      for (const item of desired) {
        const node = byId.get(item.id) as LayoutNode
        const y = Math.max(cursor, item.center)
        positions.set(item.id, { x: depth * columnWidth, y })
        cursor = y + node.height + LAYOUT_ROW_GAP
      }
      groupBottom = Math.max(groupBottom, cursor)
    })
    groupTop = groupBottom + LAYOUT_GROUP_GAP
  }

  return positions
}
