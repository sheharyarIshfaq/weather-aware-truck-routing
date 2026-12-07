import useMediaQuery from '@mui/material/useMediaQuery'
import { useCallback, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Trip } from '../api.ts'
import { fetchHeatmap, fetchPlan } from '../api.ts'
import { MapView, type PickedCheckpoint } from '../components/map/MapView.tsx'
import { Panel } from '../components/Panel.tsx'
import { PanelPill } from '../components/PanelPill.tsx'
import { RouteDetails } from '../components/RouteDetails.tsx'
import { RoutesPanel } from '../components/RoutesPanel.tsx'
import { TripForm } from '../components/TripForm.tsx'
import { usePanelFocus } from '../hooks/usePanelFocus.ts'
import { formatDuration } from '../utils/format.ts'
import { tripTitle } from '../utils/routeText.ts'

type Step = 'plan' | 'compare' | 'details'

export function TripPlannerPage() {
  const [trip, setTrip] = useState<Trip | null>(null)
  const [step, setStep] = useState<Step>('plan')
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [picked, setPicked] = useState<PickedCheckpoint | null>(null)
  const [weatherOn, setWeatherOn] = useState(true)
  const narrow = useMediaQuery('(max-width: 899.95px)')
  const panel = usePanelFocus(narrow)
  const { onFocusChange } = panel

  const plan = useQuery({
    queryKey: ['plan', trip],
    queryFn: () => fetchPlan(trip!),
    enabled: trip !== null,
    staleTime: 5 * 60_000,
    retry: false,
  })

  const heatmap = useQuery({
    queryKey: ['heatmap', trip],
    queryFn: () => fetchHeatmap(trip!),
    enabled: trip !== null,
    staleTime: 5 * 60_000,
    retry: false,
  })

  const routes = plan.data?.routes ?? []
  const selected = routes.find((route) => route.id === chosenId) ?? routes[0]
  const showDetails = step === 'details' && plan.data && selected
  const onMap = step !== 'plan' && trip !== null

  const handleFocusChange = useCallback(
    (focused: boolean) => {
      if (focused) setPicked(null)
      onFocusChange(focused)
    },
    [onFocusChange],
  )

  function submit(next: Trip) {
    setTrip(next)
    setChosenId(null)
    setPicked(null)
    setStep('compare')
  }

  function selectRoute(id: string) {
    if (id === selected?.id) return
    setChosenId(id)
    setPicked(null)
  }

  function goTo(next: Step) {
    setPicked(null)
    panel.expand()
    setStep(next)
  }

  let content
  if (step === 'plan' || !trip) {
    content = <TripForm initialTrip={trip} onSubmit={submit} />
  } else if (showDetails) {
    content = (
      <RouteDetails
        trip={trip}
        plan={plan.data}
        route={selected}
        onBack={() => goTo('compare')}
        onSwitch={selectRoute}
        onPick={(index) => setPicked({ routeId: selected.id, index })}
      />
    )
  } else {
    content = (
      <RoutesPanel
        trip={trip}
        plan={plan}
        selectedId={selected?.id ?? null}
        onSelect={selectRoute}
        onOpen={() => goTo('details')}
        onEdit={() => goTo('plan')}
      />
    )
  }

  return (
    <>
      <MapView
        trip={onMap ? trip : null}
        plan={onMap ? plan.data : undefined}
        selectedId={selected?.id ?? null}
        focused={step === 'details'}
        picked={picked}
        weather={{
          heatmap: heatmap.data,
          on: weatherOn,
          loading: heatmap.isPending || heatmap.isFetching,
          failed: heatmap.isError && !heatmap.isFetching,
          onToggle: () => setWeatherOn(!weatherOn),
          onRetry: () => heatmap.refetch(),
        }}
        quiet={panel.quiet}
        onSelectRoute={selectRoute}
        onPick={setPicked}
        onFocusChange={handleFocusChange}
        onUserMove={() => onMap && panel.collapse()}
      />
      {onMap && panel.collapsed ? (
        <PanelPill
          label={selected ? `${tripTitle(trip)} · ${formatDuration(selected.duration_s)}` : tripTitle(trip)}
          onOpen={panel.expand}
        />
      ) : (
        <Panel padded={step === 'plan'} tallOnPhone={step === 'plan'}>
          {content}
        </Panel>
      )}
    </>
  )
}
