import type { ExpressionSpecification } from 'maplibre-gl'
import { useMemo } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import type { Plan } from '../../api.ts'
import { checkpointFeatures } from './geojson.ts'

export const CHECKPOINT_LAYER = 'checkpoints'

export function CheckpointLayer({ plan, selectedId }: { plan: Plan; selectedId: string | null }) {
  const data = useMemo(() => checkpointFeatures(plan), [plan])
  const onSelected: ExpressionSpecification = ['==', ['get', 'routeId'], selectedId ?? '']

  return (
    <Source id="checkpoints" type="geojson" data={data}>
      <Layer
        id={CHECKPOINT_LAYER}
        type="circle"
        layout={{ 'circle-sort-key': ['case', onSelected, 1, 0] }}
        paint={{
          'circle-color': ['get', 'color'],
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            4,
            ['case', onSelected, ['case', ['get', 'risky'], 5, 3], ['case', ['get', 'risky'], 3.5, 2]],
            8,
            ['case', onSelected, ['case', ['get', 'risky'], 9, 6], ['case', ['get', 'risky'], 6, 4]],
          ],
          'circle-opacity': ['case', onSelected, 1, 0.6],
          'circle-stroke-color': '#fff',
          'circle-stroke-width': ['case', onSelected, 1.5, 1],
          'circle-stroke-opacity': ['case', onSelected, 1, 0.6],
        }}
      />
    </Source>
  )
}
