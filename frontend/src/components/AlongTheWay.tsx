import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { Level, Route, Trip } from '../api.ts'
import { colors, riskColors } from '../theme.ts'
import { formatPounds, formatTime, shortPlaceName } from '../utils/format.ts'
import { stretchDetail, stretchTitle } from '../utils/routeText.ts'

type Props = { route: Route; trip: Trip; arrival: Date; onPick: (index: number) => void }

export function AlongTheWay({ route, trip, arrival, onPick }: Props) {
  const firstLevel = route.stretches[0]?.level ?? 'low'

  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, mt: 1.5 }}>
      <Row time={formatTime(trip.departure)} dot={colors.secondary} line={firstLevel}>
        <Title>{shortPlaceName(trip.origin.name)}</Title>
        <Detail>Leave with {formatPounds(trip.loadLb)} lb</Detail>
      </Row>

      {route.stretches.map((stretch) => (
        <Row key={stretch.start_mi} time={formatTime(stretch.start_eta)} dot={ringColor(stretch.level)} line={stretch.level}>
          <ButtonBase
            onClick={() => onPick(stretch.peak_index)}
            sx={{ display: 'block', textAlign: 'left', borderRadius: 1, width: '100%' }}
          >
            <Title color={stretch.level === 'no_travel' ? riskColors.no_travel : undefined}>
              {stretchTitle(stretch)}
            </Title>
            <Detail>{stretchDetail(stretch, route.checkpoints[stretch.peak_index])}</Detail>
          </ButtonBase>
          {stretch.rule && (
            <Box sx={{ bgcolor: colors.subtle, borderRadius: 2, px: 2, py: 1.25, mt: 1 }}>
              <Typography sx={{ fontSize: 14, color: colors.muted }}>Load rule: {stretch.rule}</Typography>
            </Box>
          )}
        </Row>
      ))}

      <Row time={formatTime(arrival)} dot={riskColors.severe}>
        <Title>{shortPlaceName(trip.destination.name)}</Title>
        <Detail>Arrive</Detail>
      </Row>
    </Box>
  )
}

function Row({ time, dot, line, children }: { time: string; dot: string; line?: Level; children: ReactNode }) {
  return (
    <Box component="li" sx={{ display: 'grid', gridTemplateColumns: '68px 24px 1fr', columnGap: 1 }}>
      <Typography sx={{ fontSize: 14, color: colors.secondary, textAlign: 'right', pt: '2px' }}>{time}</Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Box sx={{ width: 14, height: 14, mt: '4px', borderRadius: '50%', border: `3px solid ${dot}`, bgcolor: '#fff' }} />
        {line && <Box sx={{ flex: 1, width: 3, bgcolor: ringColor(line), my: '2px' }} />}
      </Box>
      <Box sx={{ pb: 2.25, minWidth: 0 }}>{children}</Box>
    </Box>
  )
}

function Title({ children, color }: { children: ReactNode; color?: string }) {
  return <Typography sx={{ fontWeight: 700, fontSize: 16, color }}>{children}</Typography>
}

function Detail({ children }: { children: ReactNode }) {
  return <Typography sx={{ fontSize: 14, color: colors.secondary, mt: 0.25 }}>{children}</Typography>
}

// The low color is too pale to read as a thin line, so use a darker green.
function ringColor(level: Level) {
  return level === 'low' ? '#8DB39C' : riskColors[level]
}
