import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useRef, useState } from 'react'
import Map, { NavigationControl, type MapLayerMouseEvent, type MapRef } from 'react-map-gl/maplibre'
import { setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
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

// Once MapLibre is bundled it can't find its worker file next to itself, so point it there.
setWorkerUrl(workerUrl)

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'
const INITIAL_VIEW = { longitude: -98.5, latitude: 37.5, zoom: 4.3 }
const WIDE_PADDING = { top: 90, bottom: 150, left: 440, right: 70 }
const NARROW_PADDING = { top: 40, bottom: 250, left: 30, right: 30 }

export type PickedCheckpoint = { routeId: string; index: number }

export type Weather = {
  heatmap: Heatmap | undefined
  on: boolean
  loading: boolean
  failed: boolean
  onToggle: () => void
  onRetry: () => void
}

type Props = {
  trip: Trip | null
  plan: Plan | undefined
  selectedId: string | null
  focused: boolean
  picked: PickedCheckpoint | null
  weather: Weather
  quiet: boolean
  onSelectRoute: (id: string) => void
  onPick: (picked: PickedCheckpoint | null) => void
  onFocusChange: (focused: boolean) => void
  onUserMove: () => void
}

export function MapView(props: Props) {
  const { trip, plan, selectedId, focused, picked, weather, quiet, onSelectRoute, onPick, onFocusChange, onUserMove } = props
  const mapRef = useRef<MapRef>(null)
  const [hovering, setHovering] = useState(false)
  const wide = useMediaQuery('(min-width: 900px)')
  const selected = plan?.routes.find((route) => route.id === selectedId)
  const pickedRoute = plan?.routes.find((route) => route.id === picked?.routeId)
  const fitTo = focused ? selectedId : null

  useEffect(() => {
    if (!plan) return
    const routes = plan.routes.filter((route) => !fitTo || route.id === fitTo)
    const padding = wide ? WIDE_PADDING : { ...NARROW_PADDING, top: window.innerHeight * 0.5 }
    mapRef.current?.fitBounds(routesBounds(routes), { padding, duration: 600 })
  }, [plan, fitTo, wide])

  useEffect(() => {
    if (!quiet || wide || !selected) return
    mapRef.current?.fitBounds(routesBounds([selected]), { padding: { ...NARROW_PADDING, top: 80 }, duration: 600 })
  }, [quiet, wide, selected])

  useEffect(() => {
    if (!picked) return
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onPick(null)
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [picked, onPick])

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
      style={{ position: 'absolute', inset: 0, isolation: 'isolate' }}
      attributionControl={{ compact: true }}
      interactiveLayerIds={plan ? [CHECKPOINT_LAYER, ROUTE_HIT_LAYER] : []}
      onClick={handleClick}
      onMoveStart={(event) => event.originalEvent && onUserMove()}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      cursor={hovering ? 'pointer' : 'grab'}
    >
      {wide && (
        <NavigationControl position="bottom-right" showCompass={false} style={plan ? { marginBottom: 120 } : undefined} />
      )}
      {plan && (
        <RouteLayers plan={plan} selectedId={selectedId} focused={focused} dimAlternatives={quiet || weather.on} />
      )}
      {plan && weather.heatmap && <HeatmapLayer heatmap={weather.heatmap} visible={weather.on} />}
      {plan && <CheckpointLayer plan={plan} selectedId={selectedId} focused={focused || quiet} picked={picked} />}
      {trip && <EndpointLayer trip={trip} />}
      {plan && !focused && !quiet && !picked && <TimeBubbles plan={plan} selectedId={selectedId} onSelect={onSelectRoute} />}
      {wide && focused && !quiet && selected && <MileChips route={selected} />}
      {plan && trip && selected && (
        <>
          <WeatherToggle
            on={weather.on}
            loading={weather.loading}
            failed={weather.failed}
            onToggle={weather.onToggle}
            onRetry={weather.onRetry}
          />
          <WeatherBar
            route={selected}
            departure={trip.departure}
            destination={trip.destination.name}
            heatReady={Boolean(weather.heatmap && weather.on)}
            showLegend={weather.on}
            onFocusChange={onFocusChange}
          />
        </>
      )}
      {pickedRoute && picked && (
        <CheckpointPopup route={pickedRoute} index={picked.index} onClose={() => onPick(null)} />
      )}
    </Map>
  )
}
