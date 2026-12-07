import { createTheme } from '@mui/material/styles'

export const colors = {
  ink: '#15191E',
  secondary: '#545D68',
  muted: '#3B434C',
  border: '#E3E6EA',
  borderStrong: '#CDD2D8',
  subtle: '#F4F5F7',
  accent: '#1A5FD8',
  selected: '#EEF4FE',
  routeLine: '#3B7BF0',
  routeCasing: '#174AA8',
  alternative: '#C5CBD2',
}

export const riskColors = {
  low: '#D6E6DD',
  moderate: '#F2C94C',
  high: '#E8833A',
  severe: '#C2352A',
  no_travel: '#5B1E5E',
}

export const panelShadow = '0 1px 2px rgba(16,24,40,.06), 0 12px 32px rgba(16,24,40,.14)'

export const theme = createTheme({
  palette: {
    primary: { main: colors.accent },
    error: { main: riskColors.severe },
    text: { primary: colors.ink, secondary: colors.secondary },
    divider: colors.border,
    background: { default: '#fff' },
  },
  typography: {
    fontFamily: '"Public Sans", system-ui, sans-serif',
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 10 },
})
