import type { Level, Route, Stretch, Summary } from '../api.ts'
import { formatMiles, formatTime } from './format.ts'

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
