import type { Cause, Checkpoint, Level, Route, Stretch, Summary, Trip } from '../api.ts'
import { formatMiles, formatTime, shortPlaceName } from './format.ts'

export const levelLabel: Record<Level, string> = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  severe: 'Severe',
  no_travel: 'No travel',
}

const levelScore: Record<Level, number> = { low: 0, moderate: 1, high: 2, severe: 3, no_travel: 4 }

export function worstStretch(route: Route): Stretch | null {
  let worst: Stretch | null = null
  for (const stretch of route.stretches) {
    if (stretch.level === 'low') continue
    if (!worst || levelScore[stretch.level] > levelScore[worst.level]) worst = stretch
  }
  return worst
}

export function stretchSentence(stretch: Stretch | null) {
  if (!stretch) return 'Clear the whole way'
  const level = stretch.level === 'no_travel' ? 'Unsafe' : levelLabel[stretch.level]
  const near = stretch.place ? ` near ${stretch.place}` : ''
  return `${level} ${stretch.cause}${near}, ${formatTime(stretch.start_eta)} to ${formatTime(stretch.end_eta)}`
}

export function statsLine(summary: Summary) {
  const worst =
    summary.no_travel_mi > 0
      ? `${formatMiles(summary.no_travel_mi)} no-travel miles`
      : summary.severe_mi > 0
        ? `${formatMiles(summary.severe_mi)} severe miles`
        : 'No severe miles'
  const high = summary.high_mi > 0 ? `${formatMiles(summary.high_mi)} high-risk miles` : 'no high-risk miles'
  return `${worst} · ${high} · risk ${summary.avg_risk.toFixed(2)} of 4`
}

export function planSummary(routes: Route[]) {
  const safe = routes.filter((route) => route.summary.severe_mi + route.summary.no_travel_mi === 0).length
  const found = routes.length === 1 ? '1 route found.' : `${routes.length} routes found.`
  if (routes.length === 1) return safe ? `${found} It avoids severe weather.` : `${found} It has severe weather.`
  if (safe === routes.length) return `${found} All of them avoid severe weather.`
  if (safe === 0) return `${found} Every route has severe weather.`
  if (safe === 1) return `${found} Only one avoids severe weather.`
  return `${found} ${safe} avoid severe weather.`
}

export function tripTitle(trip: Trip) {
  return `${shortPlaceName(trip.origin.name)} to ${shortPlaceName(trip.destination.name)}`
}

export function stretchTitle(stretch: Stretch) {
  const miles = `mi ${formatMiles(stretch.start_mi)} to ${formatMiles(stretch.end_mi)}`
  if (stretch.level === 'low') return `Clear for ${formatMiles(stretch.end_mi - stretch.start_mi)} mi`
  if (stretch.level === 'no_travel') return `No travel · ${miles}`
  return `${levelLabel[stretch.level]} ${stretch.cause} · ${miles}`
}

export function stretchDetail(stretch: Stretch, peak: Checkpoint) {
  const until = `until ${formatTime(stretch.end_eta)}`
  if (stretch.level === 'low') return `Low risk ${until}`
  const near = stretch.place ? ` near ${stretch.place}` : ''
  return `${conditionsText(peak, stretch.cause)}${near}, ${until}`
}

export function conditionsText(checkpoint: Checkpoint, cause: Cause) {
  if (cause === 'rain') return `${checkpoint.rain.toFixed(2)} in/h rain`
  if (cause === 'snow') return `${checkpoint.snow.toFixed(1)} in/h snow`
  return `${Math.round(checkpoint.wind)} mph wind, gusts ${Math.round(checkpoint.gust)}`
}

export function precipitationText(checkpoint: Checkpoint) {
  const parts = []
  if (checkpoint.rain > 0) parts.push(`${checkpoint.rain.toFixed(2)} in/h rain`)
  if (checkpoint.snow > 0) parts.push(`${checkpoint.snow.toFixed(1)} in/h snow`)
  return parts.length ? parts.join(', ') : 'None'
}

export function stretchAt(route: Route, index: number) {
  const mi = route.checkpoints[index].mi
  return route.stretches.findLast((stretch) => stretch.start_mi <= mi) ?? null
}
