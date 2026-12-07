import { Marker } from 'react-map-gl/maplibre'
import type { Route } from '../../api.ts'
import { colors } from '../../theme.ts'
import { formatMiles, formatTime } from '../../utils/format.ts'

const EVERY_MI = 100

export function MileChips({ route }: { route: Route }) {
  const chips = route.checkpoints.filter(
    (checkpoint) => checkpoint.mi > 0 && checkpoint.mi < route.distance_mi && checkpoint.mi % EVERY_MI === 0,
  )

  return chips.map((checkpoint) => (
    <Marker key={checkpoint.mi} longitude={checkpoint.lon} latitude={checkpoint.lat} anchor="left" offset={[12, 0]}>
      <div
        style={{
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
          background: '#fff',
          color: colors.ink,
          fontSize: 13,
          fontWeight: 600,
          padding: '3px 8px',
          borderRadius: 6,
          boxShadow: '0 1px 4px rgba(16,24,40,.2)',
        }}
      >
        Mile {formatMiles(checkpoint.mi)} · {formatTime(checkpoint.eta)}
      </div>
    </Marker>
  ))
}
