import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Popup } from 'react-map-gl/maplibre'
import type { Route } from '../../api.ts'
import { colors, riskColors } from '../../theme.ts'
import { formatMiles, formatTime } from '../../utils/format.ts'
import { levelLabel, precipitationText, stretchAt } from '../../utils/routeText.ts'

type Props = { route: Route; index: number; onClose: () => void }

export function CheckpointPopup({ route, index, onClose }: Props) {
  const checkpoint = route.checkpoints[index]
  const stretch = stretchAt(route, index)
  const place = stretch?.peak_index === index ? stretch.place : null
  const mile = `Mile ${formatMiles(checkpoint.mi)}`

  return (
    <Popup
      longitude={checkpoint.lon}
      latitude={checkpoint.lat}
      offset={14}
      closeButton={false}
      closeOnClick={false}
      onClose={onClose}
      maxWidth="300px"
    >
      <Box sx={{ minWidth: 240, p: 0.5 }}>
        <Typography sx={{ fontSize: 13, color: colors.secondary }}>
          {place ? `Checkpoint · ${mile.toLowerCase()}` : 'Checkpoint'}
        </Typography>
        <Typography sx={{ fontWeight: 700, fontSize: 16, mb: 1 }}>{place ? `Near ${place}` : mile}</Typography>
        <Fact label="Truck arrives">{formatTime(checkpoint.eta)}</Fact>
        <Fact label="Risk">
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: riskColors[checkpoint.level] }} />
            <span>{levelLabel[checkpoint.level]}</span>
          </Stack>
        </Fact>
        <Fact label="Wind">
          {Math.round(checkpoint.wind)} mph, gusts {Math.round(checkpoint.gust)}
        </Fact>
        <Fact label="Rain · snow">{precipitationText(checkpoint)}</Fact>
        {checkpoint.rule && (
          <Typography sx={{ fontSize: 13, color: colors.muted, mt: 1 }}>Load rule: {checkpoint.rule}</Typography>
        )}
      </Box>
    </Popup>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2, py: 0.5 }}>
      <Typography sx={{ fontSize: 14, color: colors.secondary }}>{label}</Typography>
      <Typography component="div" sx={{ fontSize: 14, fontWeight: 600 }}>
        {children}
      </Typography>
    </Stack>
  )
}
