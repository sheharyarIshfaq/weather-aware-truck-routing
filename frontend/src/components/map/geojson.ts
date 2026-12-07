import type { FeatureCollection } from 'geojson'
import type { Plan, Route, Trip } from '../../api.ts'
import { riskColors } from '../../theme.ts'

export function routeFeatures(plan: Plan): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: plan.routes.map((route) => ({
      type: 'Feature',
      properties: { id: route.id },
      geometry: route.geometry,
    })),
  }
}

export function checkpointFeatures(plan: Plan): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: plan.routes.flatMap((route) =>
      route.checkpoints.map((checkpoint, index) => ({
        type: 'Feature' as const,
        properties: {
          routeId: route.id,
          index,
          color: riskColors[checkpoint.level],
          risky: checkpoint.level !== 'low',
        },
        geometry: { type: 'Point' as const, coordinates: [checkpoint.lon, checkpoint.lat] },
      })),
    ),
  }
}

export function endpointFeatures(trip: Trip): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { end: 'origin' }, geometry: { type: 'Point', coordinates: [trip.origin.lon, trip.origin.lat] } },
      {
        type: 'Feature',
        properties: { end: 'destination' },
        geometry: { type: 'Point', coordinates: [trip.destination.lon, trip.destination.lat] },
      },
    ],
  }
}

export function routesBounds(routes: Route[]): [[number, number], [number, number]] {
  let [west, south, east, north] = [180, 90, -180, -90]
  for (const route of routes) {
    for (const [lon, lat] of route.geometry.coordinates) {
      west = Math.min(west, lon)
      south = Math.min(south, lat)
      east = Math.max(east, lon)
      north = Math.max(north, lat)
    }
  }
  return [
    [west, south],
    [east, north],
  ]
}
