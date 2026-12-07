import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useRef } from 'react'
import { colors } from '../theme.ts'

type Props = {
  title: string
  overline?: string
  subtitle?: string
  backLabel: string
  onBack: () => void
  action?: { label: string; onClick: () => void }
}

export function PanelHeader({ title, overline, subtitle, backLabel, onBack, action }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: 'flex-start', px: 1.5, py: 2, borderBottom: `1px solid ${colors.border}`, flex: 'none' }}
    >
      <IconButton aria-label={backLabel} onClick={onBack}>
        <BackIcon />
      </IconButton>
      <Box sx={{ flex: 1, minWidth: 0, pt: 0.5 }}>
        {overline && <Typography sx={{ color: colors.secondary, fontSize: 14 }}>{overline}</Typography>}
        <Typography component="h2" ref={heading} tabIndex={-1} sx={{ fontSize: 19, fontWeight: 700, outline: 'none' }}>
          {title}
        </Typography>
        {subtitle && <Typography sx={{ color: colors.secondary, fontSize: 14 }}>{subtitle}</Typography>}
      </Box>
      {action && (
        <Button onClick={action.onClick} sx={{ fontSize: 15 }}>
          {action.label}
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
