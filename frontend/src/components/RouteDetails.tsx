import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Plan, Route, Trip } from '../api.ts'
import { colors } from '../theme.ts'
import { formatArrival, formatDuration, formatMiles } from '../utils/format.ts'
import { tripTitle } from '../utils/routeText.ts'
import { AlongTheWay } from './AlongTheWay.tsx'
import { PanelHeader } from './PanelHeader.tsx'
import { RiskSummary } from './RiskSummary.tsx'
import { ScrollArea } from './ScrollArea.tsx'
import { Verdict } from './Verdict.tsx'

type Props = {
  trip: Trip
  plan: Plan
  route: Route
  onBack: () => void
  onSwitch: (id: string) => void
  onPick: (index: number) => void
}

export function RouteDetails({ trip, plan, route, onBack, onSwitch, onPick }: Props) {
  const arrival = new Date(new Date(trip.departure).getTime() + route.duration_s * 1000)
  const recommended = plan.routes.find((candidate) => candidate.recommended)

  return (
    <>
      <PanelHeader
        overline={tripTitle(trip)}
        title={route.via || formatDuration(route.duration_s)}
        backLabel="Back to routes"
        onBack={onBack}
      />
      <ScrollArea>
        <Box sx={{ px: 2.5, pt: 2.5, pb: 2.5, borderBottom: `1px solid ${colors.border}` }}>
          <Stack direction="row" sx={{ alignItems: 'baseline', flexWrap: 'wrap', columnGap: 1.25 }}>
            <Typography sx={{ fontSize: 30, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap' }}>
              {formatDuration(route.duration_s)}
            </Typography>
            <Typography sx={{ color: colors.secondary }}>
              {formatMiles(route.distance_mi)} mi · arrive {formatArrival(trip.departure, route.duration_s)}
            </Typography>
          </Stack>
          <Box sx={{ mt: 2 }}>
            <Verdict route={route} why={plan.why} />
          </Box>
          <RiskSummary route={route} trip={trip} />
        </Box>
        <Box sx={{ px: 2.5, pt: 2.5 }}>
          <Typography component="h3" sx={{ fontWeight: 700, fontSize: 16 }}>
            Along the way
          </Typography>
          <AlongTheWay route={route} trip={trip} arrival={arrival} onPick={onPick} />
        </Box>
      </ScrollArea>
      <Box
        sx={{
          display: { xs: route.recommended ? 'none' : 'block', md: 'block' },
          px: 2.5,
          py: 2,
          borderTop: `1px solid ${colors.border}`,
          flex: 'none',
        }}
      >
        {recommended && !route.recommended ? (
          <Button variant="contained" fullWidth size="large" onClick={() => onSwitch(recommended.id)}>
            Switch to the recommended route
          </Button>
        ) : (
          <Typography sx={{ display: { xs: 'none', md: 'block' }, fontSize: 14, color: colors.secondary }}>
            {route.checkpoints.length} checkpoints, one every {trip.intervalMi} mi. Each uses the forecast for the
            hour the truck gets there.
          </Typography>
        )}
      </Box>
    </>
  )
}
