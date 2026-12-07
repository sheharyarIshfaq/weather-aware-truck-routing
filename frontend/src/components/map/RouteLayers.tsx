import type { FilterSpecification, LineLayerSpecification } from 'maplibre-gl'
import { useMemo } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import type { Plan } from '../../api.ts'
import { colors } from '../../theme.ts'
import { routeFeatures } from './geojson.ts'
import { ROUTE_DRIVEN_LAYER, drivenGradient } from './routeProgress.ts'

export const ROUTE_HIT_LAYER = 'route-hit'


const NOT_STARTED = drivenGradient(0)

type Props = { plan: Plan; selectedId: string | null; focused: boolean; dimAlternatives: boolean }

export function RouteLayers({ plan, selectedId, focused, dimAlternatives }: Props) {
  const data = useMemo(() => routeFeatures(plan), [plan])
  const isSelected: FilterSpecification = ['==', ['get', 'id'], selectedId ?? '']
  const isAlternative: FilterSpecification = ['!=', ['get', 'id'], selectedId ?? '']
  const lineLayout: LineLayerSpecification['layout'] = { 'line-join': 'round', 'line-cap': 'round' }
  const alternativeLayout = { ...lineLayout, visibility: focused ? 'none' : 'visible' } as const
  const alternativeOpacity = dimAlternatives ? 0.35 : 1

  return (
    <Source id="routes" type="geojson" data={data} lineMetrics>
      <Layer
        id="route-alt-casing"
        type="line"
        filter={isAlternative}
        layout={alternativeLayout}
        paint={{ 'line-color': '#9AA3AD', 'line-width': 6, 'line-opacity': alternativeOpacity }}
      />
      <Layer
        id="route-alt"
        type="line"
        filter={isAlternative}
        layout={alternativeLayout}
        paint={{ 'line-color': colors.alternative, 'line-width': 3.5, 'line-opacity': alternativeOpacity }}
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
      <Layer
        id={ROUTE_DRIVEN_LAYER}
        type="line"
        filter={isSelected}
        layout={lineLayout}
        paint={{ 'line-width': 5, 'line-gradient': NOT_STARTED }}
      />
      <Layer
        id={ROUTE_HIT_LAYER}
        type="line"
        filter={focused ? isSelected : ['has', 'id']}
        paint={{ 'line-color': '#000', 'line-opacity': 0, 'line-width': 16 }}
      />
    </Source>
  )
}
