import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Marker } from 'maplibre-gl'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMap } from 'react-map-gl/maplibre'
import type { Route } from '../../api.ts'
import { colors, panelShadow, riskColors } from '../../theme.ts'
import { formatDuration, formatTime } from '../../utils/format.ts'
import { LAST_HOUR, heatWeight } from '../../utils/heatmap.ts'
import { truckPath, truckPosition } from '../../utils/truck.ts'
import { HEAT_LAYER } from './HeatmapLayer.tsx'

const HOURS_PER_SECOND = 4
const TICK_HOURS = [0, 12, 24, 36, 48]
const LEGEND = [
  ['moderate', 'Moderate'],
  ['high', 'High'],
  ['severe', 'Severe'],
  ['no_travel', 'No travel'],
] as const

const weekdayTime = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })
const weekdayHour = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric' })
const hourOnly = new Intl.DateTimeFormat(undefined, { hour: 'numeric' })

type Props = { route: Route; departure: string; heatReady: boolean }

export function WeatherBar({ route, departure, heatReady }: Props) {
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
  const truck = useRef<{ marker: Marker; label: HTMLSpanElement } | null>(null)
  const [playing, setPlaying] = useState(false)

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

    const position = truckPosition(path, time)
    if (truck.current) {
      const element = truck.current.marker.getElement()
      element.style.visibility = position ? 'visible' : 'hidden'
      if (position) truck.current.marker.setLngLat(position)
      truck.current.label.textContent = time >= arrival ? `Arrived ${formatTime(arrival)}` : `Truck at ${formatTime(time)}`
    }
  }, [mapRef, start, path, arrival])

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
    const { element, label } = truckElement()
    const marker = new Marker({ element, anchor: 'left', offset: [-9, 0] }).setLngLat(path.coords[0]).addTo(map)
    truck.current = { marker, label }
    return () => {
      marker.remove()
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

  function togglePlay() {
    if (!playing && hour.current >= LAST_HOUR) hour.current = 0
    setPlaying(!playing)
  }

  return (
    <Stack
      direction="row"
      spacing={3}
      sx={{
        position: 'absolute',
        left: 440,
        right: 24,
        bottom: 24,
        alignItems: 'center',
        bgcolor: '#fff',
        borderRadius: '14px',
        boxShadow: panelShadow,
        px: 2.5,
        py: 2,
      }}
    >
      <IconButton
        onClick={togglePlay}
        aria-label={playing ? 'Pause' : 'Play the next 48 hours'}
        sx={{ bgcolor: colors.ink, color: '#fff', width: 48, height: 48, '&:hover': { bgcolor: '#2A3038' } }}
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </IconButton>

      <Box sx={{ width: 196, flex: 'none' }}>
        <Typography component="span" ref={timeLabel} sx={{ display: 'block', fontWeight: 700, fontSize: 17 }} />
        <Typography component="span" ref={offsetLabel} sx={{ display: 'block', fontSize: 14, color: colors.secondary }} />
      </Box>

      <Box sx={{ flex: 1, minWidth: 0, position: 'relative', pt: 2.5 }}>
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
          onPointerDown={() => setPlaying(false)}
          sx={rangeStyles}
        />
        <Box sx={{ position: 'relative', height: 18, mt: 0.5 }}>
          {TICK_HOURS.map((tick, index) => (
            <Typography
              key={tick}
              component="span"
              sx={{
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

      <Stack direction="row" spacing={1.5} sx={{ pl: 2.5, borderLeft: `1px solid ${colors.border}`, flex: 'none' }}>
        {LEGEND.map(([level, label]) => (
          <Stack key={level} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: riskColors[level] }} />
            <Typography sx={{ fontSize: 14 }}>{label}</Typography>
          </Stack>
        ))}
      </Stack>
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

function truckElement() {
  const element = document.createElement('div')
  element.style.cssText = 'display:flex;align-items:center;gap:6px;pointer-events:none'
  const dot = document.createElement('span')
  dot.style.cssText = `flex:none;box-sizing:border-box;width:18px;height:18px;border-radius:50%;background:${colors.ink};border:3px solid #fff;box-shadow:0 1px 4px rgba(16,24,40,.35)`
  const label = document.createElement('span')
  label.style.cssText =
    'background:#fff;border-radius:6px;padding:3px 8px;font:600 13px "Public Sans",sans-serif;white-space:nowrap;box-shadow:0 1px 4px rgba(16,24,40,.2)'
  element.append(dot, label)
  return { element, label }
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
