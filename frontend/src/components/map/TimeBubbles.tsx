import ButtonBase from '@mui/material/ButtonBase'
import { Marker } from 'react-map-gl/maplibre'
import type { Plan } from '../../api.ts'
import { colors, riskColors } from '../../theme.ts'
import { formatDuration } from '../../utils/format.ts'
import { worstStretch } from '../../utils/routeText.ts'

type Props = { plan: Plan; selectedId: string | null; onSelect: (id: string) => void }

export function TimeBubbles({ plan, selectedId, onSelect }: Props) {
  return plan.routes.map((route, index) => {
    const coords = route.geometry.coordinates
    const [lon, lat] = coords[Math.floor(coords.length * (0.4 + index * 0.12))]
    const selected = route.id === selectedId
    const worst = worstStretch(route)

    return (
      <Marker key={route.id} longitude={lon} latitude={lat} style={{ zIndex: selected ? 2 : 1 }}>
        <ButtonBase
          onClick={() => onSelect(route.id)}
          aria-label={`Select the ${formatDuration(route.duration_s)} route`}
          sx={{
            gap: 0.75,
            px: 1.25,
            py: 0.5,
            borderRadius: 2,
            fontWeight: 700,
            fontSize: 14,
            bgcolor: selected ? colors.accent : '#fff',
            color: selected ? '#fff' : colors.ink,
            boxShadow: '0 1px 4px rgba(16,24,40,.25)',
          }}
        >
          {!selected && worst && (
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: riskColors[worst.level] }} />
          )}
          {formatDuration(route.duration_s)}
        </ButtonBase>
      </Marker>
    )
  })
}
