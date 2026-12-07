import Box from '@mui/material/Box'
import FormHelperText from '@mui/material/FormHelperText'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs from 'dayjs'
import { useState } from 'react'
import { hourOptions, PICKABLE_DAYS } from '../utils/departure.ts'
import { timeZoneName } from '../utils/format.ts'

type Props = { value: string; error: string | null; onChange: (value: string) => void }

export function DepartureField({ value, error, onChange }: Props) {
  const [day, time] = value.split('T')
  const [calendarOpen, setCalendarOpen] = useState(false)
  const today = dayjs().startOf('day')

  function pickDay(next: string) {
    const hours = hourOptions(next)
    const keepsTime = hours.some((hour) => hour.value === time && !hour.disabled)
    const firstOpen = hours.find((hour) => !hour.disabled)?.value ?? time
    onChange(`${next}T${keepsTime ? time : firstOpen}`)
  }

  return (
    <Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)',
          gap: 1,
          '& .MuiPickersInputBase-root, & .MuiInputBase-input': { fontSize: { xs: 14, sm: 15 } },
        }}
      >
        <DatePicker
          value={dayjs(day)}
          onChange={(next) => next?.isValid() && pickDay(next.format('YYYY-MM-DD'))}
          minDate={today}
          maxDate={today.add(PICKABLE_DAYS - 1, 'day')}
          format="ddd, MMM D"
          views={['day']}
          open={calendarOpen}
          onOpen={() => setCalendarOpen(true)}
          onClose={() => setCalendarOpen(false)}
          slotProps={{
            field: { shouldRespectLeadingZeros: true },
            textField: { fullWidth: true, error: Boolean(error), onClick: () => setCalendarOpen(true) },
          }}
        />
        <TextField
          select
          fullWidth
          value={time}
          error={Boolean(error)}
          onChange={(event) => onChange(`${day}T${event.target.value}`)}
          slotProps={{
            select: {
              inputProps: { 'aria-label': 'Departure time' },
              MenuProps: { slotProps: { paper: { sx: { maxHeight: 320 } } } },
            },
          }}
        >
          {hourOptions(day).map((hour) => (
            <MenuItem key={hour.value} value={hour.value} disabled={hour.disabled}>
              {hour.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <FormHelperText error={Boolean(error)} sx={{ mx: 0 }}>
        {error ?? timeZoneName()}
      </FormHelperText>
    </Box>
  )
}
