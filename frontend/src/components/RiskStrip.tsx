import Box from '@mui/material/Box'
import type { Route } from '../api.ts'
import { riskColors } from '../theme.ts'
import { levelLabel } from '../utils/routeText.ts'

export function RiskStrip({ route, height = 6 }: { route: Route; height?: number }) {
  const label = route.stretches
    .map((stretch) => `${levelLabel[stretch.level]} from mile ${stretch.start_mi} to ${stretch.end_mi}`)
    .join(', ')

  return (
    <Box
      role="img"
      aria-label={`Weather risk along the route: ${label}`}
      sx={{ display: 'flex', height, borderRadius: height / 2, overflow: 'hidden', bgcolor: riskColors.low }}
    >
      {route.stretches.map((stretch) => (
        <Box
          key={stretch.start_mi}
          sx={{ flexGrow: stretch.end_mi - stretch.start_mi, bgcolor: riskColors[stretch.level] }}
        />
      ))}
    </Box>
  )
}
