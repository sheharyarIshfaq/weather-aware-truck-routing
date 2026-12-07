export type Place = { name: string; lon: number; lat: number }

export type Interval = 10 | 25 | 50

export type Trip = {
  origin: Place
  destination: Place
  departure: string
  loadLb: number
  intervalMi: Interval
}

export type Level = 'low' | 'moderate' | 'high' | 'severe' | 'no_travel'
export type Cause = 'wind' | 'rain' | 'snow' | null

export type Checkpoint = {
  mi: number
  eta: string
  lon: number
  lat: number
  wind: number
  gust: number
  rain: number
  snow: number
  level: Level
  score: number
  cause: Cause
  rule: string | null
}

export type Stretch = {
  level: Level
  cause: Cause
  rule: string | null
  start_mi: number
  end_mi: number
  start_eta: string
  end_eta: string
  peak_index: number
  place: string | null
}

export type Summary = {
  no_travel_mi: number
  severe_mi: number
  high_mi: number
  moderate_mi: number
  low_mi: number
  avg_risk: number
}

export type Route = {
  id: string
  recommended: boolean
  via: string
  distance_mi: number
  duration_s: number
  geometry: { type: 'LineString'; coordinates: [number, number][] }
  summary: Summary
  checkpoints: Checkpoint[]
  stretches: Stretch[]
}

export type Plan = { routes: Route[]; why: string; warning: string | null }

export type Heatmap = { points: [number, number][]; levels: (number | null)[][] }

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

const API_URL = import.meta.env.VITE_API_URL ?? ''

export function searchPlaces(query: string, signal?: AbortSignal) {
  return request<Place[]>(`/api/geocode?q=${encodeURIComponent(query)}`, { signal })
}

export function fetchPlan(trip: Trip) {
  return request<Plan>('/api/plan', postJson(tripBody(trip)))
}

export function fetchHeatmap(trip: Trip) {
  return request<Heatmap>('/api/heatmap', postJson(tripBody(trip)))
}

function tripBody(trip: Trip) {
  return {
    origin: { lon: trip.origin.lon, lat: trip.origin.lat },
    destination: { lon: trip.destination.lon, lat: trip.destination.lat },
    departure: trip.departure,
    load_lb: trip.loadLb,
    interval_mi: trip.intervalMi,
  }
}

function postJson(body: unknown): RequestInit {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(API_URL + path, init)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0)
  }

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(errorMessage(body) ?? `Something went wrong (${response.status}).`, response.status)
  }
  return body as T
}

function errorMessage(body: unknown): string | null {
  if (typeof body === 'string') return body
  if (Array.isArray(body)) return body.map(errorMessage).find(Boolean) ?? null
  if (body && typeof body === 'object') {
    return Object.values(body).map(errorMessage).find(Boolean) ?? null
  }
  return null
}
