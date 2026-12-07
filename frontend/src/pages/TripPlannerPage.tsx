import { useState } from 'react'
import type { Trip } from '../api.ts'
import { MapView } from '../components/MapView.tsx'
import { Panel } from '../components/Panel.tsx'
import { PlanPreview } from '../components/PlanPreview.tsx'
import { TripForm } from '../components/TripForm.tsx'

export function TripPlannerPage() {
  const [trip, setTrip] = useState<Trip | null>(null)

  return (
    <>
      <MapView />
      <Panel>
        {trip ? <PlanPreview trip={trip} onBack={() => setTrip(null)} /> : <TripForm onSubmit={setTrip} />}
      </Panel>
    </>
  )
}
