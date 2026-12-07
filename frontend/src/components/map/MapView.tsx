import { useEffect, useRef, useState } from 'react'
import Map, { NavigationControl, type MapLayerMouseEvent, type MapRef } from 'react-map-gl/maplibre'
import type { Plan, Trip } from '../../api.ts'
import { CheckpointLayer } from './CheckpointLayer.tsx'
import { EndpointLayer } from './EndpointLayer.tsx'
import { planBounds } from './geojson.ts'
import { ROUTE_HIT_LAYER, RouteLayers } from './RouteLayers.tsx'
import { TimeBubbles } from './TimeBubbles.tsx'

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'
const INITIAL_VIEW = { longitude: -98.5, latitude: 37.5, zoom: 4.3 }
const FIT_PADDING = { top: 70, bottom: 60, left: 440, right: 70 }

type Props = {
  trip: Trip | null
  plan: Plan | undefined
  selectedId: string | null
  onSelectRoute: (id: string) => void
}

export function MapView({ trip, plan, selectedId, onSelectRoute }: Props) {
  const mapRef = useRef<MapRef>(null)
  const [hovering, setHovering] = useState(false)

  useEffect(() => {
    if (plan) mapRef.current?.fitBounds(planBounds(plan), { padding: FIT_PADDING, duration: 600 })
  }, [plan])

  function handleClick(event: MapLayerMouseEvent) {
    const id = event.features?.[0]?.properties?.id
    if (typeof id === 'string') onSelectRoute(id)
  }

  return (
    <Map
      ref={mapRef}
      initialViewState={INITIAL_VIEW}
      mapStyle={MAP_STYLE}
      style={{ position: 'absolute', inset: 0 }}
      attributionControl={{ compact: true }}
      interactiveLayerIds={plan ? [ROUTE_HIT_LAYER] : []}
      onClick={handleClick}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      cursor={hovering ? 'pointer' : 'grab'}
    >
      <NavigationControl position="bottom-right" showCompass={false} />
      {plan && <RouteLayers plan={plan} selectedId={selectedId} />}
      {plan && <CheckpointLayer plan={plan} selectedId={selectedId} />}
      {trip && <EndpointLayer trip={trip} />}
      {plan && <TimeBubbles plan={plan} selectedId={selectedId} onSelect={onSelectRoute} />}
    </Map>
  )
}
