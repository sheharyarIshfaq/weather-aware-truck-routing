import type { FeatureCollection } from 'geojson'
import type { ExpressionSpecification } from 'maplibre-gl'
import type { Heatmap } from '../api.ts'

export const LAST_HOUR = 48
const MAX_LEVEL = 4

export function heatmapFeatures(heatmap: Heatmap): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: heatmap.points.map(([lon, lat], index) => {
      const properties: Record<string, number> = {}
      heatmap.levels[index].forEach((level, hour) => {
        properties[`h${hour}`] = level ?? 0
      })
      return { type: 'Feature', properties, geometry: { type: 'Point', coordinates: [lon, lat] } }
    }),
  }
}

// Blends the two nearest forecast hours so the heatmap fades between them while sliding.
export function heatWeight(hour: number): ExpressionSpecification {
  const before = Math.floor(hour)
  const after = Math.min(before + 1, LAST_HOUR)
  const share = hour - before
  return [
    '/',
    ['+', ['*', ['get', `h${before}`], 1 - share], ['*', ['get', `h${after}`], share]],
    MAX_LEVEL,
  ]
}
