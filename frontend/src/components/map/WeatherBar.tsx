import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { useMap } from 'react-map-gl/maplibre'
import type { Route } from '../../api.ts'
import { colors, panelShadow, riskColors } from '../../theme.ts'
import { formatDuration, formatMiles, formatTime, shortPlaceName } from '../../utils/format.ts'
import { LAST_HOUR, heatWeight } from '../../utils/heatmap.ts'
import { type TruckSpot, truckPath, truckSpot } from '../../utils/truck.ts'
import { HEAT_LAYER } from './HeatmapLayer.tsx'
import { ROUTE_DRIVEN_LAYER, drivenGradient } from './routeProgress.ts'
import { createTruckMarker, type TruckState } from './truckMarker.ts'
import { CONTROLS_Z } from './layers.ts'

const HOURS_PER_SECOND = 4
const TICK_HOURS = [0, 12, 24, 36, 48]
const LEGEND = [
  ['moderate', 'Moderate'],
  ['high', 'High'],
  ['severe', 'Severe'],
  ['no_travel', 'No travel'],
] as const

// How far from each edge the truck may get before the map pans to follow it.
const WIDE_FOLLOW_MARGIN = { top: 90, right: 90, bottom: 170, left: 460 }
const NARROW_FOLLOW_MARGIN = { top: 80, right: 40, bottom: 200, left: 40 }

const weekdayTime = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', hour12: true, minute: '2-digit' })
const weekdayHour = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', hour12: true })
const hourOnly = new Intl.DateTimeFormat(undefined, { hour: 'numeric', hour12: true })

type Props = {
  route: Route
  departure: string
  destination: string
  heatReady: boolean
  showLegend: boolean
  onFocusChange: (focused: boolean) => void
}

export function WeatherBar({ route, departure, destination, heatReady, showLegend, onFocusChange }: Props) {
  const { current: mapRef } = useMap()
  const start = useMemo(() => new Date(departure).getTime(), [departure])
  const path = useMemo(() => truckPath(route), [route])
  const arrivalHour = route.duration_s / 3600
  const arrival = start + route.duration_s * 1000

  const hour = useRef(0)
  const frame = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  const timeLabel = useRef<HTMLSpanElement>(null)
  const offsetLabel = useRef<HTMLSpanElement>(null)
  const truck = useRef<ReturnType<typeof createTruckMarker> | null>(null)
  const [playing, setPlaying] = useState(false)
  const [scrubbing, setScrubbing] = useState(false)
  const following = useRef(false)
  const wide = useMediaQuery('(min-width: 900px)')

  const truckState = useCallback(
    (time: number, spot: TruckSpot | null): TruckState => {
      if (!spot) return { kind: 'hidden' }
      if (time >= arrival) {
        return {
          kind: 'arrived',
          position: spot.position,
          westbound: spot.westbound,
          title: `Arrived in ${shortPlaceName(destination)}`,
          detail: `${formatTime(arrival)} · ${formatDuration(route.duration_s)} drive`,
        }
      }
      return {
        kind: 'driving',
        position: spot.position,
        westbound: spot.westbound,
        title: `Truck at ${formatTime(time)}`,
        detail: `${formatMiles(route.distance_mi - spot.mile)} mi to go`,
      }
    },
    [arrival, destination, route],
  )

  const apply = useCallback(() => {
    const map = mapRef?.getMap()
    const value = hour.current
    const time = start + value * 3_600_000

    if (map?.getLayer(HEAT_LAYER)) map.setPaintProperty(HEAT_LAYER, 'heatmap-weight', heatWeight(value))
    if (timeLabel.current) timeLabel.current.textContent = weekdayTime.format(time)
    if (offsetLabel.current) offsetLabel.current.textContent = offsetText(value)
    if (input.current) {
      input.current.value = String(value)
      input.current.style.setProperty('--progress', `${(value / LAST_HOUR) * 100}%`)
      input.current.setAttribute('aria-valuetext', weekdayTime.format(time))
    }

    const spot = truckSpot(path, time)
    truck.current?.update(truckState(time, spot))
    if (map && spot && following.current) keepInView(map, spot.position, wide ? WIDE_FOLLOW_MARGIN : NARROW_FOLLOW_MARGIN)
    if (map?.getLayer(ROUTE_DRIVEN_LAYER)) {
      const progress = spot ? Math.min(1, spot.mile / route.distance_mi) : 0
      map.setPaintProperty(ROUTE_DRIVEN_LAYER, 'line-gradient', drivenGradient(progress))
    }
  }, [mapRef, start, path, route, truckState, wide])

  const schedule = useCallback(() => {
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      apply()
    })
  }, [apply])

  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map) return
    truck.current = createTruckMarker(map, path.coords[0])
    return () => {
      truck.current?.remove()
      truck.current = null
    }
  }, [mapRef, path])

  useEffect(() => {
    apply()
  }, [apply, heatReady])

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let id = requestAnimationFrame(function tick(now) {
      hour.current = Math.min(LAST_HOUR, hour.current + ((now - last) / 1000) * HOURS_PER_SECOND)
      last = now
      apply()
      if (hour.current >= LAST_HOUR) setPlaying(false)
      else id = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(id)
  }, [playing, apply])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  useEffect(() => {
    following.current = playing
    onFocusChange(playing || scrubbing)
  }, [playing, scrubbing, onFocusChange])

  useEffect(() => {
    if (!scrubbing) return
    const stop = () => setScrubbing(false)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [scrubbing])

  function togglePlay() {
    if (!playing && hour.current >= LAST_HOUR) hour.current = 0
    setPlaying(!playing)
  }

  return (
    <Stack
      direction="row"
      useFlexGap
      sx={{
        position: 'absolute',
        zIndex: CONTROLS_Z,
        left: { xs: 12, md: 440 },
        right: { xs: 12, md: 24 },
        bottom: { xs: 34, md: 24 },
        flexWrap: 'wrap',
        columnGap: { xs: 2, lg: 3 },
        rowGap: 1.5,
        alignItems: 'center',
        bgcolor: '#fff',
        borderRadius: '14px',
        boxShadow: panelShadow,
        px: { xs: 2, md: 2.5 },
        py: { xs: 1.5, md: 2 },
      }}
    >
      <IconButton
        onClick={togglePlay}
        aria-label={playing ? 'Pause' : 'Play the next 48 hours'}
        sx={{ bgcolor: colors.ink, color: '#fff', width: 48, height: 48, '&:hover': { bgcolor: '#2A3038' } }}
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </IconButton>

      <Box sx={{ width: { xs: 112, sm: 196 }, flex: 'none', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
        <Typography
          component="span"
          ref={timeLabel}
          sx={{ display: 'block', fontWeight: 700, fontSize: { xs: 15, sm: 17 }, fontVariantNumeric: 'inherit' }}
        />
        <Typography component="span" ref={offsetLabel}
          sx={{ display: { xs: 'none', sm: 'block' }, fontSize: 14, color: colors.secondary, fontVariantNumeric: 'inherit' }}
        />
      </Box>

      <Box sx={{ flex: '1 1 140px', minWidth: 0, position: 'relative', pt: 2.5 }}>
        {arrivalHour <= LAST_HOUR && <ArrivalTick hour={arrivalHour} time={arrival} />}
        <Box
          component="input"
          ref={input}
          type="range"
          min={0}
          max={LAST_HOUR}
          step={0.05}
          defaultValue={0}
          aria-label="Forecast time"
          onInput={(event) => {
            hour.current = Number((event.target as HTMLInputElement).value)
            schedule()
          }}
          onPointerDown={() => {
            setPlaying(false)
            setScrubbing(true)
          }}
          sx={rangeStyles}
        />
        <Box sx={{ position: 'relative', height: 18, mt: 0.5 }}>
          {TICK_HOURS.map((tick, index) => (
            <Typography
              key={tick}
              component="span"
              sx={{
                display: {
                  xs: index === 0 || index === TICK_HOURS.length - 1 ? 'block' : 'none',
                  sm: index % 2 ? 'none' : 'block',
                  lg: 'block',
                },
                position: 'absolute',
                left: `${(tick / LAST_HOUR) * 100}%`,
                transform: index === 0 ? 'none' : index === TICK_HOURS.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)',
                fontSize: 13,
                color: colors.secondary,
                whiteSpace: 'nowrap',
              }}
            >
              {tickLabel(start, tick)}
            </Typography>
          ))}
        </Box>
      </Box>

      {showLegend && (
        <Stack
          direction="row"
          useFlexGap
          sx={{
            flexWrap: 'wrap',
            columnGap: 1.5,
            rowGap: 0.5,
            flex: { xs: '1 1 100%', lg: 'none' },
            justifyContent: { xs: 'center', lg: 'flex-start' },
            pl: { lg: 2.5 },
            borderLeft: { lg: `1px solid ${colors.border}` },
          }}
        >
          {LEGEND.map(([level, label]) => (
            <Stack key={level} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: riskColors[level] }} />
              <Typography sx={{ fontSize: 14 }}>{label}</Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </Stack>
  )
}

// The range thumb never reaches the outer 11 px of the track, so the tick is placed inside that inset.
function ArrivalTick({ hour, time }: { hour: number; time: number }) {
  const left = `calc(11px + (100% - 22px) * ${hour / LAST_HOUR})`
  const nearEnd = hour / LAST_HOUR > 0.8

  return (
    <Box aria-hidden sx={{ position: 'absolute', top: 0, left, height: 42, pointerEvents: 'none' }}>
      <Typography
        component="span"
        sx={{
          position: 'absolute',
          top: -2,
          transform: nearEnd ? 'translateX(-100%)' : 'translateX(-50%)',
          fontSize: 12,
          fontWeight: 600,
          color: colors.accent,
          whiteSpace: 'nowrap',
        }}
      >
        Arrive {formatTime(time)}
      </Typography>
      <Box sx={{ position: 'absolute', top: 17, left: -1, width: 2, height: 14, bgcolor: colors.accent, borderRadius: 1 }} />
    </Box>
  )
}

function keepInView(map: MapLibreMap, position: [number, number], margin: typeof WIDE_FOLLOW_MARGIN) {
  if (map.isMoving()) return
  const { x, y } = map.project(position)
  const { clientWidth: width, clientHeight: height } = map.getContainer()
  const outside = x < margin.left || x > width - margin.right || y < margin.top || y > height - margin.bottom
  if (outside) map.panTo(position, { duration: 900 })
}

function offsetText(hour: number) {
  if (hour < 0.05) return 'At departure'
  return `${formatDuration(Math.round(hour * 60) * 60)} after departure`
}

function tickLabel(start: number, hour: number) {
  const time = start + hour * 3_600_000
  const sameDayAsPrevious =
    hour > 0 && new Date(time).toDateString() === new Date(time - 12 * 3_600_000).toDateString()
  return sameDayAsPrevious ? hourOnly.format(time) : weekdayHour.format(time)
}

const rangeStyles = {
  '--progress': '0%',
  width: '100%',
  height: 24,
  m: 0,
  appearance: 'none',
  background: 'transparent',
  cursor: 'pointer',
  '&::-webkit-slider-runnable-track': {
    height: 6,
    borderRadius: 3,
    background: `linear-gradient(to right, ${colors.ink} var(--progress), ${colors.border} var(--progress))`,
  },
  '&::-moz-range-track': { height: 6, borderRadius: 3, background: colors.border },
  '&::-moz-range-progress': { height: 6, borderRadius: 3, background: colors.ink },
  '&::-webkit-slider-thumb': {
    appearance: 'none',
    width: 22,
    height: 22,
    mt: '-8px',
    borderRadius: '50%',
    background: colors.ink,
    border: '3px solid #fff',
    boxShadow: '0 1px 4px rgba(16,24,40,.35)',
  },
  '&::-moz-range-thumb': {
    width: 16,
    height: 16,
    borderRadius: '50%',
    background: colors.ink,
    border: '3px solid #fff',
  },
  '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 4, borderRadius: 2 },
}

function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M4 2.5v11l9-5.5z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M4 2h3v12H4zM9 2h3v12H9z" />
    </svg>
  )
}
