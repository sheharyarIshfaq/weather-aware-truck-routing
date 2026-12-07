import { formatTime } from './format.ts'

// The forecast reaches about 16 days, and the trip itself needs a day or two of it.
export const PICKABLE_DAYS = 15
const HOUR_MS = 3_600_000

export type Option = { value: string; label: string; disabled: boolean }

export function hourOptions(day: string, now = new Date()): Option[] {
  return Array.from({ length: 24 }, (_, hour) => {
    const value = `${String(hour).padStart(2, '0')}:00`
    const start = new Date(`${day}T${value}`)
    return { value, label: formatTime(start), disabled: start.getTime() + HOUR_MS <= now.getTime() }
  })
}
