import { useState, type SubmitEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useQueryClient } from '@tanstack/react-query'
import type { Interval, Place, Trip } from '../api.ts'
import { searchPlaces } from '../api.ts'
import { defaultDeparture, formatPounds, inputValueToIso, parsePounds, timeZoneName, toInputValue } from '../utils/format.ts'
import { colors, riskColors } from '../theme.ts'
import { PlaceField, type PlaceInput } from './PlaceField.tsx'

const FORECAST_DAYS = 15
const HOUR_MS = 3_600_000

const DALLAS: Place = { name: 'Dallas, Texas, United States', lon: -96.799759, lat: 32.781339 }
const DENVER: Place = { name: 'Denver, Colorado, United States', lon: -104.986109, lat: 39.741681 }

type PlaceProblem = { message: string; suggestion: Place | null }

type Props = { initialTrip: Trip | null; onSubmit: (trip: Trip) => void }

export function TripForm({ initialTrip, onSubmit }: Props) {
  const queryClient = useQueryClient()
  const start = initialTrip ?? { origin: DALLAS, destination: DENVER, loadLb: 38_000, intervalMi: 25 as Interval }
  const [origin, setOrigin] = useState<PlaceInput>({ text: start.origin.name, place: start.origin })
  const [destination, setDestination] = useState<PlaceInput>({ text: start.destination.name, place: start.destination })
  const [departure, setDeparture] = useState(() =>
    initialTrip ? toInputValue(new Date(initialTrip.departure)) : defaultDeparture(),
  )
  const [loadText, setLoadText] = useState(formatPounds(start.loadLb))
  const [intervalMi, setIntervalMi] = useState<Interval>(start.intervalMi)
  const [problems, setProblems] = useState<Record<string, PlaceProblem>>({})
  const [checking, setChecking] = useState(false)

  const load = parsePounds(loadText)
  const departureProblem = checkDeparture(departure)

  async function resolve(input: PlaceInput, emptyMessage: string): Promise<Place | PlaceProblem> {
    if (input.place) return input.place
    const text = input.text.trim()
    if (!text) return { message: emptyMessage, suggestion: null }

    const matches = await queryClient.query({
      queryKey: ['geocode', text],
      queryFn: () => searchPlaces(text),
      staleTime: Infinity,
    })
    const best = matches[0]
    if (best && best.name.toLowerCase().startsWith(text.toLowerCase())) return best
    return { message: `We couldn’t find “${text}”. Try a city and state.`, suggestion: best ?? null }
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    setChecking(true)
    try {
      const [from, to] = await Promise.all([
        resolve(origin, 'Enter a starting point.'),
        resolve(destination, 'Enter a destination.'),
      ])
      const found: Record<string, PlaceProblem> = {}
      if (!('lon' in from)) found.origin = from
      if (!('lon' in to)) found.destination = to
      if ('lon' in from && 'lon' in to && from.lon === to.lon && from.lat === to.lat) {
        found.destination = { message: 'Pick a destination that isn’t the starting point.', suggestion: null }
      }
      setProblems(found)
      if (Object.keys(found).length === 0 && 'lon' in from && 'lon' in to && load !== null && !departureProblem) {
        onSubmit({
          origin: from,
          destination: to,
          departure: inputValueToIso(departure),
          loadLb: load,
          intervalMi,
        })
      }
    } catch {
      setProblems({ origin: { message: 'Place search is not available right now. Try again.', suggestion: null } })
    } finally {
      setChecking(false)
    }
  }

  function pick(place: Place, set: (value: PlaceInput) => void, field: string) {
    set({ text: place.name, place })
    setProblems((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function swap() {
    setOrigin(destination)
    setDestination(origin)
    setProblems({})
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
        Plan a trip
      </Typography>
      <Typography sx={{ color: colors.secondary, mt: 0.5, mb: 2.5, fontSize: 15 }}>
        We check the forecast at each stop along the way, for the hour your truck gets there.
      </Typography>

      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <RouteDots />
        <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
          <PlaceField label="Starting point" value={origin} onChange={setOrigin} error={problems.origin?.message} />
          <Suggestion problem={problems.origin} onPick={(place) => pick(place, setOrigin, 'origin')} />
          <PlaceField
            label="Destination"
            value={destination}
            onChange={setDestination}
            error={problems.destination?.message}
          />
          <Suggestion problem={problems.destination} onPick={(place) => pick(place, setDestination, 'destination')} />
        </Stack>
        <Box sx={{ pt: '36px' }}>
          <IconButton aria-label="Swap start and destination" onClick={swap}>
            <SwapIcon />
          </IconButton>
        </Box>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1.6fr) minmax(0, 1fr)' },
          gap: 1.5,
          mt: 2.5,
          '& .MuiInputBase-input': { px: 1.5, fontSize: 15 },
          '& .MuiFormHelperText-root': { mx: 0 },
        }}
      >
        <Box>
          <FieldLabel htmlFor="departure">Leaving</FieldLabel>
          <TextField
            id="departure"
            type="datetime-local"
            fullWidth
            value={departure}
            onChange={(event) => setDeparture(event.target.value)}
            error={Boolean(departureProblem)}
            helperText={departureProblem ?? timeZoneName()}
          />
        </Box>
        <Box>
          <FieldLabel htmlFor="load">Load weight</FieldLabel>
          <TextField
            id="load"
            fullWidth
            value={loadText}
            onChange={(event) => setLoadText(event.target.value)}
            onBlur={() => setLoadText(load === null ? '' : formatPounds(load))}
            error={load === null}
            helperText={load === null ? 'Enter the load in pounds.' : ' '}
            slotProps={{
              htmlInput: { inputMode: 'numeric' },
              input: { endAdornment: <InputAdornment position="end">lb</InputAdornment> },
            }}
          />
        </Box>
      </Box>

      <Box sx={{ bgcolor: colors.subtle, borderRadius: '10px', px: 2, py: 1.5, mt: 1, fontSize: 14, color: colors.muted }}>
        Heavy loads are riskier in strong wind. Over 30,000 lb, 45 mph wind means no travel.
      </Box>

      <FieldLabel id="interval-label" sx={{ mt: 2.5 }}>
        Check the weather every
      </FieldLabel>
      <ToggleButtonGroup
        exclusive
        fullWidth
        value={intervalMi}
        onChange={(_, value: Interval | null) => value && setIntervalMi(value)}
        aria-labelledby="interval-label"
        sx={{
          bgcolor: colors.subtle,
          borderRadius: '10px',
          p: '3px',
          gap: '3px',
          '& .MuiToggleButton-root': {
            border: 0,
            borderRadius: '8px !important',
            color: colors.secondary,
            fontWeight: 500,
            fontSize: 15,
            textTransform: 'none',
          },
          '& .Mui-selected': {
            bgcolor: '#fff !important',
            color: `${colors.ink} !important`,
            fontWeight: 600,
            boxShadow: '0 1px 2px rgba(16,24,40,.12)',
          },
        }}
      >
        {[10, 25, 50].map((miles) => (
          <ToggleButton key={miles} value={miles}>
            {miles} mi
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <Typography sx={{ color: colors.secondary, fontSize: 14, mt: 1 }}>
        Shorter gaps catch more local weather.
      </Typography>

      <Button type="submit" variant="contained" fullWidth size="large" disabled={checking} sx={{ mt: 2.5, py: 1.5, fontSize: 16 }}>
        {checking ? 'Checking places…' : 'Find the safest route'}
      </Button>
    </Box>
  )
}

function checkDeparture(value: string) {
  if (!value) return 'Pick a departure time.'
  const time = new Date(value).getTime()
  if (time < Date.now() - HOUR_MS) return 'Pick a time that hasn’t passed.'
  if (time > Date.now() + FORECAST_DAYS * 24 * HOUR_MS) return `Forecasts only reach ${FORECAST_DAYS} days ahead.`
  return null
}

function Suggestion({ problem, onPick }: { problem?: PlaceProblem; onPick: (place: Place) => void }) {
  if (!problem?.suggestion) return null
  const suggestion = problem.suggestion
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Typography sx={{ fontSize: 14, color: colors.secondary, whiteSpace: 'nowrap' }}>Did you mean</Typography>
      <Chip label={suggestion.name} variant="outlined" onClick={() => onPick(suggestion)} />
    </Stack>
  )
}

function FieldLabel({ children, ...props }: { children: string; htmlFor?: string; id?: string; sx?: object }) {
  return (
    <Typography component="label" {...props} sx={{ display: 'block', fontWeight: 600, fontSize: 15, mb: 0.75, ...props.sx }}>
      {children}
    </Typography>
  )
}

function RouteDots() {
  return (
    <Stack sx={{ alignItems: 'center', gap: 0.75, pt: '20px' }} aria-hidden>
      <svg width="16" height="16">
        <circle cx="8" cy="8" r="5.5" fill="none" stroke={colors.secondary} strokeWidth="2.5" />
      </svg>
      <svg width="4" height="18">
        <circle cx="2" cy="3" r="1.5" fill={colors.borderStrong} />
        <circle cx="2" cy="9" r="1.5" fill={colors.borderStrong} />
        <circle cx="2" cy="15" r="1.5" fill={colors.borderStrong} />
      </svg>
      <svg width="16" height="20" viewBox="0 0 14 18">
        <path d="M7 17s6-6.1 6-10.2A6 6 0 0 0 1 6.8C1 10.9 7 17 7 17z" fill={riskColors.severe} />
        <circle cx="7" cy="7" r="2.2" fill="#fff" />
      </svg>
    </Stack>
  )
}

function SwapIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 3v12M3 6l3-3 3 3M12 15V3M9 12l3 3 3-3" />
    </svg>
  )
}
