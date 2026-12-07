import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import { colors } from '../../theme.ts'
import { CONTROLS_Z } from './layers.ts'

type Props = { on: boolean; loading: boolean; failed: boolean; onToggle: () => void; onRetry: () => void }

export function WeatherToggle({ on, loading, failed, onToggle, onRetry }: Props) {
  const active = on && !failed

  return (
    <Button
      onClick={failed ? onRetry : onToggle}
      aria-pressed={failed ? undefined : on}
      startIcon={loading && on ? <CircularProgress size={16} color="inherit" /> : <LayersIcon />}
      sx={{
        position: 'absolute',
        zIndex: CONTROLS_Z,
        top: { xs: 'auto', md: 24 },
        bottom: { xs: 196, md: 'auto' },
        right: { xs: 12, md: 24 },
        px: 2,
        py: 1,
        fontSize: 16,
        fontWeight: 600,
        borderRadius: 2.5,
        bgcolor: active ? colors.ink : '#fff',
        color: active ? '#fff' : failed ? colors.secondary : colors.ink,
        boxShadow: '0 1px 2px rgba(16,24,40,.06), 0 6px 16px rgba(16,24,40,.12)',
        '&:hover': { bgcolor: active ? '#2A3038' : colors.subtle },
      }}
    >
      {failed ? 'Retry weather' : 'Weather'}
    </Button>
  )
}

function LayersIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="m12 3 9 5-9 5-9-5 9-5z" />
      <path d="m3 13 9 5 9-5" />
    </svg>
  )
}
