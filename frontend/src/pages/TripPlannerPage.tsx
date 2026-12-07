import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Trip } from '../api.ts'
import { fetchPlan } from '../api.ts'
import { MapView } from '../components/map/MapView.tsx'
import { Panel } from '../components/Panel.tsx'
import { RoutesPanel } from '../components/RoutesPanel.tsx'
import { TripForm } from '../components/TripForm.tsx'

export function TripPlannerPage() {
  const [trip, setTrip] = useState<Trip | null>(null)
  const [editing, setEditing] = useState(true)
  const [chosenId, setChosenId] = useState<string | null>(null)

  const plan = useQuery({
    queryKey: ['plan', trip],
    queryFn: () => fetchPlan(trip!),
    enabled: trip !== null,
    staleTime: 5 * 60_000,
    retry: false,
  })

  const routes = plan.data?.routes ?? []
  const selectedId = routes.some((route) => route.id === chosenId) ? chosenId : (routes[0]?.id ?? null)
  const showRoutes = !editing && trip !== null

  function submit(next: Trip) {
    setTrip(next)
    setChosenId(null)
    setEditing(false)
  }

  return (
    <>
      <MapView
        trip={showRoutes ? trip : null}
        plan={showRoutes ? plan.data : undefined}
        selectedId={selectedId}
        onSelectRoute={setChosenId}
      />
      <Panel padded={!showRoutes}>
        {showRoutes ? (
          <RoutesPanel
            trip={trip}
            plan={plan}
            selectedId={selectedId}
            onSelect={setChosenId}
            onOpen={setChosenId}
            onEdit={() => setEditing(true)}
          />
        ) : (
          <TripForm initialTrip={trip} onSubmit={submit} />
        )}
      </Panel>
    </>
  )
}
