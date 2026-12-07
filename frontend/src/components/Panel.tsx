import type { ReactNode } from 'react'
import Paper from '@mui/material/Paper'
import { panelShadow } from '../theme.ts'

export function Panel({ children, padded = true }: { children: ReactNode; padded?: boolean }) {
  return (
    <Paper
      elevation={0}
      sx={{
        position: 'absolute',
        top: 24,
        left: 24,
        width: 392,
        maxHeight: 'calc(100% - 48px)',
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
