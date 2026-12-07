import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Trip } from '../api.ts'
import { colors } from '../theme.ts'
import { formatDayTime, formatPounds, shortPlaceName } from '../utils/format.ts'

type Props = { trip: Trip; onBack: () => void; action?: string }

export function PanelHeader({ trip, onBack, action }: Props) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: 'flex-start', px: 1.5, py: 2, borderBottom: `1px solid ${colors.border}` }}
    >
      <IconButton aria-label="Back to trip" onClick={onBack}>
        <BackIcon />
      </IconButton>
      <Box sx={{ flex: 1, minWidth: 0, pt: 0.5 }}>
        <Typography component="h2" sx={{ fontSize: 19, fontWeight: 700 }}>
          {shortPlaceName(trip.origin.name)} to {shortPlaceName(trip.destination.name)}
        </Typography>
        <Typography sx={{ color: colors.secondary, fontSize: 14 }}>
          {formatDayTime(trip.departure)} · {formatPounds(trip.loadLb)} lb · every {trip.intervalMi} mi
        </Typography>
      </Box>
      {action && (
        <Button onClick={onBack} sx={{ fontSize: 15 }}>
          {action}
        </Button>
      )}
    </Stack>
  )
}

function BackIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 4 6 9l5 5" />
    </svg>
  )
}
