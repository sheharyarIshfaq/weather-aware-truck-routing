import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Route } from '../api.ts'
import { colors, riskColors } from '../theme.ts'
import { formatArrival, formatDuration, formatMiles } from '../utils/format.ts'
import { statsLine, stretchSentence, worstStretch } from '../utils/routeText.ts'
import { RiskStrip } from './RiskStrip.tsx'

type Props = {
  route: Route
  departure: string
  selected: boolean
  onSelect: () => void
  onOpen: () => void
}

export function RouteCard({ route, departure, selected, onSelect, onOpen }: Props) {
  const worst = worstStretch(route)

  return (
    <ButtonBase
      onClick={selected ? onOpen : onSelect}
      aria-pressed={selected}
      aria-label={`${formatDuration(route.duration_s)} ${route.via}${selected ? ', open trip details' : ''}`}
      sx={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        px: 2.5,
        py: 2,
        borderBottom: `1px solid ${colors.border}`,
        borderLeft: `3px solid ${selected ? colors.accent : 'transparent'}`,
        bgcolor: selected ? colors.selected : '#fff',
        transition: 'background-color .12s',
        '&:hover': { bgcolor: selected ? colors.selected : colors.subtle },
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography sx={{ fontSize: 22, fontWeight: 700 }}>{formatDuration(route.duration_s)}</Typography>
        <Tag route={route} />
        <Typography sx={{ ml: 'auto !important', color: colors.secondary }}>
          {formatMiles(route.distance_mi)} mi
        </Typography>
      </Stack>
      <Typography sx={{ color: colors.secondary, fontSize: 15, mt: 0.25 }}>
        {route.via}
        {route.via && ' · '}arrive {formatArrival(departure, route.duration_s)}
      </Typography>

      <Box sx={{ mt: 1.5 }}>
        <RiskStrip route={route} />
      </Box>

      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 1.5 }}>
        <Box
          sx={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            flex: 'none',
            bgcolor: worst ? riskColors[worst.level] : riskColors.low,
          }}
        />
        <Typography sx={{ fontSize: 15 }}>{stretchSentence(worst)}</Typography>
      </Stack>
      <Typography sx={{ color: colors.secondary, fontSize: 14, mt: 0.5 }}>{statsLine(route.summary)}</Typography>

      {selected && (
        <Typography sx={{ color: colors.accent, fontWeight: 600, fontSize: 15, mt: 1.25 }}>
          See trip details
        </Typography>
      )}
    </ButtonBase>
  )
}

function Tag({ route }: { route: Route }) {
  if (route.recommended) {
    return <Pill background="#E3F1E8" color="#1E6B3E" label="Recommended" />
  }
  if (route.summary.no_travel_mi > 0) {
    return <Pill background="#F1E6F1" color={riskColors.no_travel} label="No travel" />
  }
  return null
}

function Pill({ background, color, label }: { background: string; color: string; label: string }) {
  return (
    <Box component="span" sx={{ bgcolor: background, color, fontWeight: 600, fontSize: 13, px: 1, py: 0.25, borderRadius: 1.5 }}>
      {label}
    </Box>
  )
}
