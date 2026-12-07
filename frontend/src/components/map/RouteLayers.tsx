import type { FilterSpecification } from 'maplibre-gl'
import { useMemo } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import type { Plan } from '../../api.ts'
import { colors } from '../../theme.ts'
import { routeFeatures } from './geojson.ts'

export const ROUTE_HIT_LAYER = 'route-hit'

export function RouteLayers({ plan, selectedId }: { plan: Plan; selectedId: string | null }) {
  const data = useMemo(() => routeFeatures(plan), [plan])
  const isSelected: FilterSpecification = ['==', ['get', 'id'], selectedId ?? '']
  const isAlternative: FilterSpecification = ['!=', ['get', 'id'], selectedId ?? '']
  const lineLayout = { 'line-join': 'round', 'line-cap': 'round' } as const

  return (
    <Source id="routes" type="geojson" data={data}>
      <Layer
        id="route-alt-casing"
        type="line"
        filter={isAlternative}
        layout={lineLayout}
        paint={{ 'line-color': '#9AA3AD', 'line-width': 6 }}
      />
      <Layer
        id="route-alt"
        type="line"
        filter={isAlternative}
        layout={lineLayout}
        paint={{ 'line-color': colors.alternative, 'line-width': 3.5 }}
      />
      <Layer
        id="route-selected-casing"
        type="line"
        filter={isSelected}
        layout={lineLayout}
        paint={{ 'line-color': colors.routeCasing, 'line-width': 8 }}
      />
      <Layer
        id="route-selected"
        type="line"
        filter={isSelected}
        layout={lineLayout}
        paint={{ 'line-color': colors.routeLine, 'line-width': 5 }}
      />
      <Layer id={ROUTE_HIT_LAYER} type="line" paint={{ 'line-color': '#000', 'line-opacity': 0, 'line-width': 16 }} />
    </Source>
  )
}
