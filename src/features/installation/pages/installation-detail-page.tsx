import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, AlertTriangle, CheckCircle2, FileSignature, GraduationCap } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyState } from '@/components/shared/empty-state'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useInstallation, useUpdateInstallation, type InstallationStatus } from '@/features/installation/api'
import { useStaffDirectory } from '@/features/crm/api'
import { formatDate } from '@/lib/utils'
import { ApiError } from '@/lib/api-client'

const CHECKLIST_ITEMS = [
  'Site readiness verification',
  'Power supply & electrical connection',
  'Machine unboxing & inspection',
  'Mechanical alignment & leveling',
  'Pneumatic / hydraulic connections',
  'Control panel & PLC configuration',
  'Safety interlock testing',
  'Dry run (no-load test)',
  'Load test / trial run',
  'Calibration & accuracy check',
  'Operator training session',
  'Documentation handover',
]

const NEXT_STATUS: Partial<Record<InstallationStatus, InstallationStatus>> = {
  scheduled: 'in-progress',
  'in-progress': 'completed',
}

export function InstallationDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: installation, isLoading, isError, error } = useInstallation(id)
  const { data: engineers } = useStaffDirectory({ role: 'field_service_engineer' })
  const updateInstallation = useUpdateInstallation(id)

  if (isLoading) {
    return <PageSkeleton />
  }

  if (isError || !installation) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Installation not found"
        description={error?.message ?? 'This installation job may have been removed.'}
      />
    )
  }

  async function handleToggleItem(index: number, checked: boolean) {
    const nextDone = checked ? index + 1 : index
    try {
      await updateInstallation.mutateAsync({ checklist_done: nextDone })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update checklist')
    }
  }

  async function handleAdvanceStatus() {
    const next = NEXT_STATUS[installation!.status]
    if (!next) return
    try {
      await updateInstallation.mutateAsync({ status: next })
      toast.success(`Marked as ${next}`)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update status')
    }
  }

  async function handleToggleSignoff() {
    try {
      await updateInstallation.mutateAsync({ customer_signed: !installation!.customerSigned })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update sign-off')
    }
  }

  async function handleToggleTraining() {
    try {
      await updateInstallation.mutateAsync({ training_completed: !installation!.trainingCompleted })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update training status')
    }
  }

  async function handleEngineerChange(engineerId: string) {
    try {
      await updateInstallation.mutateAsync({ engineer_id: Number(engineerId) })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to assign engineer')
    }
  }

  const nextStatus = NEXT_STATUS[installation.status]

  return (
    <div>
      <Button variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground" onClick={() => navigate('/installation')}>
        <ArrowLeft /> Back to Installation
      </Button>
      <PageHeader
        title={installation.id}
        description={`${installation.salesOrder?.customer?.name ?? 'Unknown customer'} · Order ${installation.salesOrder?.id ?? '—'}`}
        actions={
          <>
            <StatusBadge status={installation.status} className="text-sm px-3 py-1" />
            {nextStatus && (
              <Button size="sm" onClick={handleAdvanceStatus} disabled={updateInstallation.isPending}>
                Mark as {nextStatus === 'in-progress' ? 'In Progress' : 'Completed'}
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="text-base">Installation Checklist</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-1">
              {CHECKLIST_ITEMS.map((item, index) => (
                <label key={item} className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent/40">
                  <Checkbox
                    checked={index < installation.checklistDone}
                    onCheckedChange={(checked) => handleToggleItem(index, !!checked)}
                  />
                  <span className={`text-sm ${index < installation.checklistDone ? 'text-muted-foreground line-through' : ''}`}>{item}</span>
                </label>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Job Details</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Scheduled</span><span className="font-medium">{formatDate(installation.scheduledDate)}</span></div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Engineer</span>
                <Select value={installation.engineer ? String(installation.engineer.id) : undefined} onValueChange={handleEngineerChange}>
                  <SelectTrigger size="sm" className="w-40"><SelectValue placeholder="Assign" /></SelectTrigger>
                  <SelectContent>
                    {(engineers ?? []).map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>{e.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Sign-off &amp; Training</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-2 text-sm"><FileSignature className="size-4 text-muted-foreground" /> Customer Sign-off</div>
                {installation.customerSigned ? (
                  <Badge variant="success"><CheckCircle2 className="size-3" /> Signed</Badge>
                ) : (
                  <Button size="sm" variant="outline" onClick={handleToggleSignoff} disabled={updateInstallation.isPending}>Mark Signed</Button>
                )}
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-2 text-sm"><GraduationCap className="size-4 text-muted-foreground" /> Operator Training</div>
                {installation.trainingCompleted ? (
                  <Badge variant="success"><CheckCircle2 className="size-3" /> Completed</Badge>
                ) : (
                  <Button size="sm" variant="outline" onClick={handleToggleTraining} disabled={updateInstallation.isPending}>Mark Completed</Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
