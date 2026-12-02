import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, AlertTriangle, CalendarPlus, CheckCircle2, XCircle, Calendar } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { EmptyState } from '@/components/shared/empty-state'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useAmcContract, useUpdateAmcVisit } from '@/features/amc/api'
import { ScheduleVisitDialog } from '@/features/amc/components/schedule-visit-dialog'
import { formatCurrency, formatDate } from '@/lib/utils'
import { ApiError } from '@/lib/api-client'

export function AmcDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const { data: contract, isLoading, isError, error } = useAmcContract(id)
  const updateVisit = useUpdateAmcVisit(id)

  if (isLoading) {
    return <PageSkeleton />
  }

  if (isError || !contract) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="AMC contract not found"
        description={error?.message ?? 'This contract may have been removed.'}
      />
    )
  }

  async function handleVisitStatus(visitId: number, status: 'completed' | 'missed') {
    try {
      await updateVisit.mutateAsync({ id: visitId, status })
      toast.success(status === 'completed' ? 'Visit marked completed' : 'Visit marked missed')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update visit')
    }
  }

  return (
    <div>
      <Button variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground" onClick={() => navigate('/amc')}>
        <ArrowLeft /> Back to AMC Contracts
      </Button>
      <PageHeader
        title={contract.id}
        description={`${contract.customer?.name ?? 'Unknown customer'} · ${contract.machine} (${contract.serialNumber})`}
        actions={
          <>
            <StatusBadge status={contract.status} className="text-sm px-3 py-1" />
            <Button size="sm" onClick={() => setScheduleOpen(true)}>
              <CalendarPlus /> Schedule Visit
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
        <Card className="py-4"><CardContent className="px-4"><p className="text-xs text-muted-foreground">Coverage</p><p className="mt-1 text-sm font-semibold">{formatDate(contract.startDate)} – {formatDate(contract.endDate)}</p></CardContent></Card>
        <Card className="py-4"><CardContent className="px-4"><p className="text-xs text-muted-foreground">Contract Value</p><p className="mt-1 text-lg font-semibold">{formatCurrency(contract.value)}</p></CardContent></Card>
        <Card className="py-4"><CardContent className="px-4"><p className="text-xs text-muted-foreground">Engineer</p><p className="mt-1 text-lg font-semibold">{contract.assignedEngineer?.name ?? 'Unassigned'}</p></CardContent></Card>
        <Card className="py-4">
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground">Visits Completed</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Progress value={(contract.visitsCompleted / contract.visitsPerYear) * 100} className="w-16" />
              <span className="text-sm font-semibold">{contract.visitsCompleted}/{contract.visitsPerYear}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Maintenance Visit Schedule</CardTitle></CardHeader>
        <CardContent>
          {contract.visits.length === 0 ? (
            <EmptyState icon={Calendar} title="No visits scheduled" description="Schedule the first preventive maintenance visit for this contract." />
          ) : (
            <div className="flex flex-col gap-3">
              {contract.visits.map((v) => (
                <div key={v.id} className="flex items-start gap-3 rounded-lg border p-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Calendar className="size-4" />
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{formatDate(v.scheduledDate)}</p>
                      <StatusBadge status={v.status} />
                    </div>
                    {v.notes && <p className="mt-1 text-sm text-muted-foreground">{v.notes}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {v.engineer?.name ?? 'Unassigned'}
                      {v.completedDate ? ` · Completed ${formatDate(v.completedDate)}` : ''}
                    </p>
                  </div>
                  {v.status === 'scheduled' && (
                    <div className="flex shrink-0 gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleVisitStatus(v.id, 'completed')} disabled={updateVisit.isPending}>
                        <CheckCircle2 /> Completed
                      </Button>
                      <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => handleVisitStatus(v.id, 'missed')} disabled={updateVisit.isPending}>
                        <XCircle /> Missed
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ScheduleVisitDialog open={scheduleOpen} onOpenChange={setScheduleOpen} contractId={id} />
    </div>
  )
}
