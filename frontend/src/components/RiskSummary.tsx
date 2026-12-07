import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Level, Route, Trip } from '../api.ts'
import { colors, riskColors } from '../theme.ts'
import { formatMiles, shortPlaceName } from '../utils/format.ts'
import { RiskStrip } from './RiskStrip.tsx'

export function RiskSummary({ route, trip }: { route: Route; trip: Trip }) {
  const { summary } = route
  const items: [Level, number][] = [
    ['low', summary.low_mi],
    ['moderate', summary.moderate_mi],
    ['high', summary.high_mi],
    ['severe', summary.severe_mi],
    ['no_travel', summary.no_travel_mi],
  ]
  const shown = items.filter(([level, miles]) => miles > 0 || level !== 'no_travel')

  return (
    <Box sx={{ mt: 2.5 }}>
      <RiskStrip route={route} height={8} />
      <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.75 }}>
        <Typography sx={{ fontSize: 13, color: colors.secondary }}>{shortPlaceName(trip.origin.name)}</Typography>
        <Typography sx={{ fontSize: 13, color: colors.secondary }}>
          {shortPlaceName(trip.destination.name)}
        </Typography>
      </Stack>
      <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, mt: 1 }}>
        {shown.map(([level, miles], index) => (
          <Stack key={level} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            {miles > 0 && <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: riskColors[level] }} />}
            <Typography sx={{ fontSize: 14, color: colors.muted }}>
              {formatMiles(miles)}
              {index === 0 ? ' mi' : ''} {level === 'no_travel' ? 'no travel' : level}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  )
}
