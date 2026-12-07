import { useEffect, useRef, useState } from 'react'
import Map, { NavigationControl, type MapLayerMouseEvent, type MapRef } from 'react-map-gl/maplibre'
import type { Heatmap, Plan, Trip } from '../../api.ts'
import { CHECKPOINT_LAYER, CheckpointLayer } from './CheckpointLayer.tsx'
import { CheckpointPopup } from './CheckpointPopup.tsx'
import { EndpointLayer } from './EndpointLayer.tsx'
import { HeatmapLayer } from './HeatmapLayer.tsx'
import { routesBounds } from './geojson.ts'
import { MileChips } from './MileChips.tsx'
import { ROUTE_HIT_LAYER, RouteLayers } from './RouteLayers.tsx'
import { TimeBubbles } from './TimeBubbles.tsx'
import { WeatherBar } from './WeatherBar.tsx'
import { WeatherToggle } from './WeatherToggle.tsx'

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'
const INITIAL_VIEW = { longitude: -98.5, latitude: 37.5, zoom: 4.3 }
const FIT_PADDING = { top: 90, bottom: 150, left: 440, right: 70 }

export type PickedCheckpoint = { routeId: string; index: number }

export type Weather = {
  heatmap: Heatmap | undefined
  on: boolean
  loading: boolean
  failed: boolean
  onToggle: () => void
}

type Props = {
  trip: Trip | null
  plan: Plan | undefined
  selectedId: string | null
  focused: boolean
  picked: PickedCheckpoint | null
  weather: Weather
  onSelectRoute: (id: string) => void
  onPick: (picked: PickedCheckpoint | null) => void
}

export function MapView({ trip, plan, selectedId, focused, picked, weather, onSelectRoute, onPick }: Props) {
  const mapRef = useRef<MapRef>(null)
  const [hovering, setHovering] = useState(false)
  const selected = plan?.routes.find((route) => route.id === selectedId)
  const pickedRoute = plan?.routes.find((route) => route.id === picked?.routeId)
  const fitTo = focused ? selectedId : null

  useEffect(() => {
    if (!plan) return
    const routes = plan.routes.filter((route) => !fitTo || route.id === fitTo)
    mapRef.current?.fitBounds(routesBounds(routes), { padding: FIT_PADDING, duration: 600 })
  }, [plan, fitTo])

  useEffect(() => {
    const map = mapRef.current
    const checkpoint = pickedRoute && picked ? pickedRoute.checkpoints[picked.index] : null
    if (map && checkpoint && !map.getBounds().contains([checkpoint.lon, checkpoint.lat])) {
      map.easeTo({ center: [checkpoint.lon, checkpoint.lat], duration: 500 })
    }
  }, [pickedRoute, picked])

  function handleClick(event: MapLayerMouseEvent) {
    const feature = event.features?.[0]
    if (feature?.layer.id === CHECKPOINT_LAYER) {
      const { routeId, index } = feature.properties as { routeId: string; index: number }
      onSelectRoute(routeId)
      onPick({ routeId, index })
      return
    }
    if (feature?.layer.id === ROUTE_HIT_LAYER) onSelectRoute(feature.properties.id as string)
    onPick(null)
  }

  return (
    <Map
      ref={mapRef}
      initialViewState={INITIAL_VIEW}
      mapStyle={MAP_STYLE}
      style={{ position: 'absolute', inset: 0 }}
      attributionControl={{ compact: true }}
      interactiveLayerIds={plan ? [CHECKPOINT_LAYER, ROUTE_HIT_LAYER] : []}
      onClick={handleClick}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      cursor={hovering ? 'pointer' : 'grab'}
    >
      <NavigationControl position="bottom-right" showCompass={false} style={plan ? { marginBottom: 120 } : undefined} />
      {plan && <RouteLayers plan={plan} selectedId={selectedId} focused={focused} />}
      {plan && weather.heatmap && <HeatmapLayer heatmap={weather.heatmap} visible={weather.on} />}
      {plan && <CheckpointLayer plan={plan} selectedId={selectedId} focused={focused} picked={picked} />}
      {trip && <EndpointLayer trip={trip} />}
      {plan && !focused && <TimeBubbles plan={plan} selectedId={selectedId} onSelect={onSelectRoute} />}
      {focused && selected && <MileChips route={selected} />}
      {plan && trip && selected && (
        <>
          <WeatherToggle on={weather.on} loading={weather.loading} failed={weather.failed} onToggle={weather.onToggle} />
          <WeatherBar
            route={selected}
            departure={trip.departure}
            destination={trip.destination.name}
            heatReady={Boolean(weather.heatmap && weather.on)} />
        </>
      )}
      {pickedRoute && picked && (
        <CheckpointPopup route={pickedRoute} index={picked.index} onClose={() => onPick(null)} />
      )}
    </Map>
  )
}
