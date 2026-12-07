import { useMemo } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import type { Heatmap } from '../../api.ts'
import { heatmapFeatures, heatWeight } from '../../utils/heatmap.ts'

export const HEAT_LAYER = 'weather-heat'

const INITIAL_WEIGHT = heatWeight(0)

export function HeatmapLayer({ heatmap, visible }: { heatmap: Heatmap; visible: boolean }) {
  const data = useMemo(() => heatmapFeatures(heatmap), [heatmap])

  return (
    <Source id="weather" type="geojson" data={data}>
      <Layer
        id={HEAT_LAYER}
        type="heatmap"
        beforeId="route-alt-casing"
        layout={{ visibility: visible ? 'visible' : 'none' }}
        paint={{
          'heatmap-weight': INITIAL_WEIGHT,
          'heatmap-intensity': 1.8,
          'heatmap-radius': ['interpolate', ['exponential', 2], ['zoom'], 3, 9, 8, 290],
          'heatmap-opacity': 0.75,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0,
            'rgba(242, 201, 76, 0)',
            0.1,
            'rgba(242, 201, 76, 0)',
            0.25,
            'rgba(242, 201, 76, 0.7)',
            0.45,
            '#E8833A',
            0.7,
            '#C2352A',
            0.95,
            '#5B1E5E',
          ],
        }}
      />
    </Source>
  )
}
