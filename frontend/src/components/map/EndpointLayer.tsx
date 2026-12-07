import { useMemo } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import type { Trip } from '../../api.ts'
import { colors, riskColors } from '../../theme.ts'
import { endpointFeatures } from './geojson.ts'

export function EndpointLayer({ trip }: { trip: Trip }) {
  const data = useMemo(() => endpointFeatures(trip), [trip])

  return (
    <Source id="endpoints" type="geojson" data={data}>
      <Layer
        id="endpoints"
        type="circle"
        paint={{
          'circle-color': ['match', ['get', 'end'], 'origin', colors.secondary, riskColors.severe],
          'circle-radius': 7,
          'circle-stroke-color': '#fff',
          'circle-stroke-width': 2.5,
        }}
      />
    </Source>
  )
}
