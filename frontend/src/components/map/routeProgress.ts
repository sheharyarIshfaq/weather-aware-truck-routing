import type { ExpressionSpecification } from 'maplibre-gl'

export const ROUTE_DRIVEN_LAYER = 'route-driven'
const DRIVEN_COLOR = '#0E2A66'

// line-progress runs from 0 at the start of the line to 1 at the end.
export function drivenGradient(progress: number): ExpressionSpecification {
  return ['step', ['line-progress'], DRIVEN_COLOR, progress, 'rgba(0, 0, 0, 0)']
}
