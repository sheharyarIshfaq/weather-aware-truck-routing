import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Trip } from '../api.ts'
import { fetchHeatmap, fetchPlan } from '../api.ts'
import { MapView, type PickedCheckpoint } from '../components/map/MapView.tsx'
import { Panel } from '../components/Panel.tsx'
import { RouteDetails } from '../components/RouteDetails.tsx'
import { RoutesPanel } from '../components/RoutesPanel.tsx'
import { TripForm } from '../components/TripForm.tsx'

type Step = 'plan' | 'compare' | 'details'

export function TripPlannerPage() {
  const [trip, setTrip] = useState<Trip | null>(null)
  const [step, setStep] = useState<Step>('plan')
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [picked, setPicked] = useState<PickedCheckpoint | null>(null)
  const [weatherOn, setWeatherOn] = useState(false)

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
    setStep(next)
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
          loading: heatmap.isPending,
          failed: heatmap.isError,
          onToggle: () => setWeatherOn(!weatherOn),
        }}
        onSelectRoute={selectRoute}
        onPick={setPicked}
      />
      <Panel padded={step === 'plan'}>
        {step === 'plan' || !trip ? (
          <TripForm initialTrip={trip} onSubmit={submit} />
        ) : showDetails ? (
          <RouteDetails
            trip={trip}
            plan={plan.data}
            route={selected}
            onBack={() => goTo('compare')}
            onSwitch={selectRoute}
            onPick={(index) => setPicked({ routeId: selected.id, index })}
          />
        ) : (
          <RoutesPanel
            trip={trip}
            plan={plan}
            selectedId={selected?.id ?? null}
            onSelect={selectRoute}
            onOpen={() => goTo('details')}
            onEdit={() => goTo('plan')}
          />
        )}
      </Panel>
    </>
  )
}
