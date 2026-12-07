import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import { MapView } from './map/MapView.tsx'
import { panelShadow } from './theme.ts'

function App() {
  return (
    <>
      <MapView />
      <Paper
        elevation={0}
        sx={{
          position: 'absolute',
          top: 24,
          left: 24,
          width: 392,
          p: 3,
          borderRadius: '14px',
          boxShadow: panelShadow,
        }}
      >
        <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
          Plan a trip
        </Typography>
      </Paper>
    </>
  )
}

export default App
