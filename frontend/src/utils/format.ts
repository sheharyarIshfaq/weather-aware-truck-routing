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
