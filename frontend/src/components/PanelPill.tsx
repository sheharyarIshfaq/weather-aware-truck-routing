import ButtonBase from '@mui/material/ButtonBase'
import Typography from '@mui/material/Typography'
import { colors, panelShadow } from '../theme.ts'

export function PanelPill({ label, onOpen }: { label: string; onOpen: () => void }) {
  return (
    <ButtonBase
      onClick={onOpen}
      aria-label={`${label}. Show the trip panel`}
      sx={{
        position: 'absolute',
        top: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        maxWidth: 'calc(100% - 24px)',
        gap: 1,
        px: 2,
        py: 1.25,
        bgcolor: '#fff',
        borderRadius: 999,
        boxShadow: panelShadow,
      }}
    >
      <Typography noWrap sx={{ fontWeight: 600, fontSize: 15, color: colors.ink }}>
        {label}
      </Typography>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke={colors.secondary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m3.5 5.5 3.5 3.5 3.5-3.5" />
      </svg>
    </ButtonBase>
  )
}
