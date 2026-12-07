import type { ReactNode } from 'react'
import Paper from '@mui/material/Paper'
import { panelShadow } from '../theme.ts'

type Props = { children: ReactNode; padded?: boolean; tallOnPhone?: boolean }

export function Panel({ children, padded = true, tallOnPhone = false }: Props) {
  return (
    <Paper
      elevation={0}
      sx={{
        position: 'absolute',
        top: { xs: 12, md: 24 },
        left: { xs: 12, md: 24 },
        width: { xs: 'calc(100% - 24px)', md: 392 },
        maxHeight: { xs: tallOnPhone ? 'calc(100% - 24px)' : '55%', md: 'calc(100% - 48px)' },
        display: 'flex',
        flexDirection: 'column',
        overflow: padded ? 'auto' : 'hidden',
        p: padded ? 3 : 0,
        borderRadius: '14px',
        boxShadow: panelShadow,
      }}
    >
      {children}
    </Paper>
  )
}
