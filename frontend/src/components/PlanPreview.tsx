import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'
import type { Trip } from '../api.ts'
import { fetchPlan } from '../api.ts'

export function PlanPreview({ trip, onBack }: { trip: Trip; onBack: () => void }) {
  const plan = useQuery({ queryKey: ['plan', trip], queryFn: () => fetchPlan(trip) })
  return (
    <>
      <Button onClick={onBack}>Back</Button>
      <Typography sx={{ mt: 1 }}>
        {plan.isPending && 'Finding routes…'}
        {plan.isError && plan.error.message}
        {plan.data && `${plan.data.routes.length} routes found. ${plan.data.why}`}
      </Typography>
    </>
  )
}
