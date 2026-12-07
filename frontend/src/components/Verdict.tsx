import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { Route } from '../api.ts'
import { riskColors } from '../theme.ts'
import { formatMiles, formatTime } from '../utils/format.ts'
import { stretchSentence, worstStretch } from '../utils/routeText.ts'

const tones = {
  good: { background: '#E3F1E8', color: '#1E6B3E' },
  bad: { background: '#F1E6F1', color: riskColors.no_travel },
  neutral: { background: '#F4F5F7', color: '#15191E' },
}

export function Verdict({ route, why }: { route: Route; why: string }) {
  const { tone, label, text } = verdict(route, why)

  return (
    <Box sx={{ bgcolor: tones[tone].background, borderRadius: 2, px: 2, py: 1.5 }}>
      <Typography sx={{ fontSize: 15 }}>
        <Box component="strong" sx={{ color: tones[tone].color }}>
          {label}
        </Box>{' '}
        {text}
      </Typography>
    </Box>
  )
}

function verdict(route: Route, why: string) {
  const worst = worstStretch(route)

  if (route.recommended) {
    const expect = worst ? ` Expect ${lowerFirst(stretchSentence(worst))}.` : ''
    return { tone: 'good' as const, label: 'Recommended.', text: `${why}${expect}` }
  }
  if (worst?.level === 'no_travel') {
    const near = worst.place ? ` near ${worst.place}` : ''
    const when = `from ${formatTime(worst.start_eta)} to ${formatTime(worst.end_eta)}`
    return {
      tone: 'bad' as const,
      label: 'Not recommended.',
      text: `${formatMiles(route.summary.no_travel_mi)} mi are unsafe to drive${near}, ${when}.`,
    }
  }
  const text = worst ? `${stretchSentence(worst)}.` : 'Clear the whole way, but the recommended route is quicker.'
  return { tone: 'neutral' as const, label: 'Not recommended.', text }
}

function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}
