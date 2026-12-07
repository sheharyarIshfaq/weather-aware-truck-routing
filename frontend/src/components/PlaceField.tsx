import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import { useQuery } from '@tanstack/react-query'
import type { Place } from '../api.ts'
import { searchPlaces } from '../api.ts'
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts'

export type PlaceInput = { text: string; place: Place | null }

type Props = {
  label: string
  value: PlaceInput
  onChange: (value: PlaceInput) => void
  error?: string
}

export function PlaceField({ label, value, onChange, error }: Props) {
  const query = useDebouncedValue(value.text.trim(), 250)
  const search = useQuery({
    queryKey: ['geocode', query],
    queryFn: ({ signal }) => searchPlaces(query, signal),
    enabled: query.length >= 2 && !value.place,
    staleTime: Infinity,
  })
  const options = search.data ?? []
  const searching = query.length >= 2 && !value.place
  const hint = !searching
    ? undefined
    : search.isError
      ? 'Place search is unavailable right now.'
      : search.isSuccess && options.length === 0
        ? 'No matching places. Try a city and state.'
        : undefined

  return (
    <Autocomplete<Place, false, false, true>
      freeSolo
      options={value.place ? [] : options}
      value={value.place}
      inputValue={value.text}
      loading={search.isFetching}
      filterOptions={(all) => all}
      getOptionLabel={(option) => (typeof option === 'string' ? option : option.name)}
      isOptionEqualToValue={(option, selected) =>
        typeof selected !== 'string' && option.lon === selected.lon && option.lat === selected.lat
      }
      onInputChange={(_, text, reason) => {
        if (reason === 'input' || reason === 'clear') onChange({ text, place: null })
      }}
      onChange={(_, selected) => {
        if (selected && typeof selected !== 'string') onChange({ text: selected.name, place: selected })
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder={label}
          error={Boolean(error)}
          helperText={error ?? hint}
          slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, 'aria-label': label } }}
        />
      )}
    />
  )
}
