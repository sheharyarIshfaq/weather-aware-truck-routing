import type { Route } from '../api.ts'

const EARTH_RADIUS_MI = 3958.8
// Looking a bit down the road keeps small bends from flipping the icon back and forth.
const HEADING_LOOKAHEAD_MI = 20

export type TruckPath = { coords: [number, number][]; miles: number[]; etas: number[]; stops: number[]; scale: number }

export function truckPath(route: Route): TruckPath {
  const coords = route.geometry.coordinates
  const miles = [0]
  for (let i = 1; i < coords.length; i++) miles.push(miles[i - 1] + distanceMi(coords[i - 1], coords[i]))
  const scale = miles[miles.length - 1] / route.distance_mi
  return {
    coords,
    miles,
    etas: route.checkpoints.map((checkpoint) => new Date(checkpoint.eta).getTime()),
    stops: route.checkpoints.map((checkpoint) => checkpoint.mi * scale),
    scale,
  }
}

export type TruckSpot = { position: [number, number]; mile: number; westbound: boolean }

export function truckSpot(path: TruckPath, time: number): TruckSpot | null {
  const { etas, stops } = path
  if (time < etas[0]) return null
  if (time >= etas[etas.length - 1]) {
    const end = path.miles[path.miles.length - 1]
    return {
      position: path.coords[path.coords.length - 1],
      mile: stops[stops.length - 1] / path.scale,
      westbound: isWestbound(path, end - HEADING_LOOKAHEAD_MI),
    }
  }
  const next = Math.max(1, etas.findIndex((eta) => eta >= time))
  const span = etas[next] - etas[next - 1]
  const share = span ? (time - etas[next - 1]) / span : 1
  const mile = stops[next - 1] + (stops[next] - stops[next - 1]) * share
  return { position: pointAtMile(path, mile), mile: mile / path.scale, westbound: isWestbound(path, mile) }
}

function isWestbound(path: TruckPath, mile: number) {
  const from = pointAtMile(path, Math.max(0, mile))
  const to = pointAtMile(path, mile + HEADING_LOOKAHEAD_MI)
  return to[0] < from[0]
}

function pointAtMile({ coords, miles }: TruckPath, mile: number): [number, number] {
  const found = miles.findIndex((value) => value >= mile)
  if (found === -1) return coords[coords.length - 1]
  const next = Math.max(1, found)
  const span = miles[next] - miles[next - 1]
  const share = span ? (mile - miles[next - 1]) / span : 0
  const [lon1, lat1] = coords[next - 1]
  const [lon2, lat2] = coords[next]
  return [lon1 + (lon2 - lon1) * share, lat1 + (lat2 - lat1) * share]
}

function distanceMi([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]) {
  const toRad = Math.PI / 180
  const dLat = (lat2 - lat1) * toRad
  const dLon = (lon2 - lon1) * toRad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_MI * Math.asin(Math.sqrt(a))
}
