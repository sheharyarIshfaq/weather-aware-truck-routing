export function defaultDeparture() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(6, 0, 0, 0)
  return toInputValue(tomorrow)
}

export function toInputValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

export function inputValueToIso(value: string) {
  return new Date(value).toISOString()
}

export function timeZoneName() {
  const parts = new Intl.DateTimeFormat(undefined, { timeZoneName: 'longGeneric' }).formatToParts(new Date())
  return parts.find((part) => part.type === 'timeZoneName')?.value ?? ''
}

export function formatPounds(value: number) {
  return value.toLocaleString('en-US')
}

export function parsePounds(text: string) {
  const digits = text.replace(/[^0-9]/g, '')
  return digits ? Number(digits) : null
}

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', hour12: true, minute: '2-digit' })
const weekdayTimeFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', hour12: true, minute: '2-digit' })
const dayTimeFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  hour12: true,
  minute: '2-digit',
})

export function formatDuration(seconds: number) {
  const minutes = Math.round(seconds / 60)
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`
}

export function formatTime(moment: string | number | Date) {
  return timeFormat.format(new Date(moment))
}

export function formatDayTime(moment: string | Date) {
  return dayTimeFormat.format(new Date(moment))
}

export function formatArrival(departureIso: string, durationS: number) {
  const departure = new Date(departureIso)
  const arrival = new Date(departure.getTime() + durationS * 1000)
  const sameDay = arrival.toDateString() === departure.toDateString()
  return sameDay ? timeFormat.format(arrival) : weekdayTimeFormat.format(arrival)
}

export function formatMiles(miles: number) {
  return Math.round(miles).toLocaleString('en-US')
}

export function shortPlaceName(name: string) {
  return name.split(',')[0]
}
