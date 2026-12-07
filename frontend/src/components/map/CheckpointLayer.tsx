import type { ExpressionSpecification, FilterSpecification } from 'maplibre-gl'
import { useMemo } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import type { Plan } from '../../api.ts'
import { colors } from '../../theme.ts'
import type { PickedCheckpoint } from './MapView.tsx'
import { checkpointFeatures } from './geojson.ts'

export const CHECKPOINT_LAYER = 'checkpoints'

type Props = { plan: Plan; selectedId: string | null; focused: boolean; picked: PickedCheckpoint | null }

export function CheckpointLayer({ plan, selectedId, focused, picked }: Props) {
  const data = useMemo(() => checkpointFeatures(plan), [plan])
  const onSelected: ExpressionSpecification = ['==', ['get', 'routeId'], selectedId ?? '']
  const isPicked: ExpressionSpecification = [
    'all',
    ['==', ['get', 'routeId'], picked?.routeId ?? ''],
    ['==', ['get', 'index'], picked?.index ?? -1],
  ]
  const filter: FilterSpecification = focused ? onSelected : ['has', 'routeId']

  return (
    <Source id="checkpoints" type="geojson" data={data}>
      <Layer
        id={CHECKPOINT_LAYER}
        type="circle"
        filter={filter}
        layout={{ 'circle-sort-key': ['case', isPicked, 2, onSelected, 1, 0] }}
        paint={{
          'circle-color': ['case', isPicked, colors.ink, ['get', 'color']],
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            4,
            ['case', isPicked, 7, onSelected, ['case', ['get', 'risky'], 5, 3], ['case', ['get', 'risky'], 3.5, 2]],
            8,
            ['case', isPicked, 11, onSelected, ['case', ['get', 'risky'], 9, 6], ['case', ['get', 'risky'], 6, 4]],
          ],
          'circle-opacity': ['case', onSelected, 1, 0.6],
          'circle-stroke-color': '#fff',
          'circle-stroke-width': ['case', isPicked, 2.5, onSelected, 1.5, 1],
          'circle-stroke-opacity': ['case', onSelected, 1, 0.6],
        }}
      />
    </Source>
  )
}
