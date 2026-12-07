import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { UseQueryResult } from '@tanstack/react-query'
import type { Plan, Trip } from '../api.ts'
import { ApiError } from '../api.ts'
import { colors } from '../theme.ts'
import { formatDayTime, formatPounds } from '../utils/format.ts'
import { planSummary, tripTitle } from '../utils/routeText.ts'
import { PanelHeader } from './PanelHeader.tsx'
import { RouteCard } from './RouteCard.tsx'
import { ScrollArea } from './ScrollArea.tsx'

type Props = {
  trip: Trip
  plan: UseQueryResult<Plan, Error>
  selectedId: string | null
  onSelect: (id: string) => void
  onOpen: (id: string) => void
  onEdit: () => void
}

export function RoutesPanel({ trip, plan, selectedId, onSelect, onOpen, onEdit }: Props) {
  return (
    <>
      <PanelHeader
        title={tripTitle(trip)}
        subtitle={`${formatDayTime(trip.departure)} · ${formatPounds(trip.loadLb)} lb · every ${trip.intervalMi} mi`}
        backLabel="Back to trip"
        onBack={onEdit}
        action={{ label: 'Edit', onClick: onEdit }}
      />
      {plan.isPending && <Loading />}
      {plan.isError && <PlanError error={plan.error} onRetry={() => plan.refetch()} onEdit={onEdit} />}
      {plan.data && (
        <>
          <Box sx={{ px: 2.5, py: 1.75, bgcolor: colors.subtle, borderBottom: `1px solid ${colors.border}` }}>
            <Typography sx={{ fontSize: 15 }}>{planSummary(plan.data.routes)}</Typography>
            {plan.data.warning && (
              <Typography sx={{ fontSize: 14, color: colors.ink, fontWeight: 600, mt: 0.5 }}>
                {plan.data.warning}
              </Typography>
            )}
          </Box>
          <ScrollArea moreLabel="More routes">
            {plan.data.routes.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                departure={trip.departure}
                selected={route.id === selectedId}
                onSelect={() => onSelect(route.id)}
                onOpen={() => onOpen(route.id)}
              />
            ))}
          </ScrollArea>
          <Typography sx={{ px: 2.5, py: 1.75, fontSize: 14, color: colors.secondary }}>
            Ranked by no-travel and severe miles first, then high-risk miles, average risk and drive time.
          </Typography>
        </>
      )}
    </>
  )
}

function Loading() {
  return (
    <Box aria-busy="true">
      <Box sx={{ px: 2.5, py: 2, bgcolor: colors.subtle, borderBottom: `1px solid ${colors.border}` }}>
        <Typography sx={{ fontSize: 15, mb: 1.25 }}>Finding routes and checking the weather at each stop</Typography>
        <LinearProgress sx={{ borderRadius: 2 }} />
      </Box>
      {[0, 1, 2].map((row) => (
        <Box key={row} sx={{ px: 2.5, py: 2, borderBottom: `1px solid ${colors.border}` }}>
          <Skeleton width="35%" height={30} />
          <Skeleton width="60%" />
          <Skeleton height={14} sx={{ my: 0.5 }} />
          <Skeleton width="75%" />
        </Box>
      ))}
    </Box>
  )
}

function PlanError({ error, onRetry, onEdit }: { error: Error; onRetry: () => void; onEdit: () => void }) {
  const status = error instanceof ApiError ? error.status : 0
  const isTripProblem = status === 400 || status === 422
  const title =
    status === 503 ? 'We couldn’t get the forecast' : isTripProblem ? 'We couldn’t plan this trip' : 'Something went wrong'

  return (
    <Box sx={{ p: 3 }} role="alert">
      <CloudIcon />
      <Typography component="h3" sx={{ fontSize: 20, fontWeight: 700, mt: 1.5 }}>
        {title}
      </Typography>
      <Typography sx={{ color: colors.muted, mt: 1 }}>{error.message}</Typography>
      <Stack direction="row" spacing={1.5} sx={{ mt: 2.5 }}>
        {isTripProblem ? (
          <Button variant="contained" onClick={onEdit}>
            Edit trip
          </Button>
        ) : (
          <>
            <Button variant="contained" onClick={onRetry}>
              Try again
            </Button>
            <Button variant="outlined" onClick={onEdit}>
              Edit trip
            </Button>
          </>
        )}
      </Stack>
    </Box>
  )
}

function CloudIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={colors.secondary} strokeWidth="1.6" strokeLinecap="round" aria-hidden>
      <path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 9.1 4.5 4.5 0 0 0 7 18z" />
      <path d="M12 10v3.5M12 16h.01" />
    </svg>
  )
}
