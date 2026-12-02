import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, AlertTriangle, ShieldCheck, Headphones } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/shared/empty-state'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useTrackedMachine } from '@/features/machine-tracking/api'
import { formatCurrency, formatDate } from '@/lib/utils'

export function MachineDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: machine, isLoading, isError, error } = useTrackedMachine(id ? Number(id) : undefined)

  if (isLoading) {
    return <PageSkeleton />
  }

  if (isError || !machine) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Machine not found"
        description={error?.message ?? 'This machine record may have been removed.'}
      />
    )
  }

  return (
    <div>
      <Button variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground" onClick={() => navigate('/machine-tracking')}>
        <ArrowLeft /> Back to Machine Tracking
      </Button>
      <PageHeader
        title={machine.productName}
        description={
          <span>
            <span className="font-mono text-xs">{machine.serialNumber}</span>
            {machine.customer && (
              <>
                {' · '}
                <button className="hover:text-primary hover:underline" onClick={() => navigate(`/customers/${machine.customer!.id}`)}>
                  {machine.customer.name}
                </button>
              </>
            )}
          </span>
        }
        actions={
          <>
            <StatusBadge status={machine.status} className="text-sm px-3 py-1" />
            {machine.amcActive ? <Badge variant="success">AMC Active</Badge> : <Badge variant="muted">No AMC</Badge>}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 mb-6">
        <Card className="py-4"><CardContent className="px-4"><p className="text-xs text-muted-foreground">Installed On</p><p className="mt-1 text-lg font-semibold">{formatDate(machine.installedOn)}</p></CardContent></Card>
        <Card className="py-4"><CardContent className="px-4"><p className="text-xs text-muted-foreground">Warranty Ends</p><p className="mt-1 text-lg font-semibold">{machine.warrantyEndsOn ? formatDate(machine.warrantyEndsOn) : '—'}</p></CardContent></Card>
        <Card className="py-4"><CardContent className="px-4"><p className="text-xs text-muted-foreground">Open/Active Tickets</p><p className="mt-1 text-lg font-semibold">{machine.serviceTickets.filter((t) => t.status === 'open' || t.status === 'in-progress').length}</p></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="size-4" /> AMC Contracts</CardTitle></CardHeader>
          <CardContent>
            {machine.amcContracts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No AMC contracts for this machine.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Contract</TableHead>
                    <TableHead>Coverage</TableHead>
                    <TableHead>Visits</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {machine.amcContracts.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.id}</TableCell>
                      <TableCell>{formatDate(a.startDate)} – {formatDate(a.endDate)}</TableCell>
                      <TableCell>{a.visitsCompleted} / {a.visitsPerYear}</TableCell>
                      <TableCell className="text-right">{formatCurrency(a.value)}</TableCell>
                      <TableCell><StatusBadge status={a.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Headphones className="size-4" /> Service History</CardTitle></CardHeader>
          <CardContent>
            {machine.serviceTickets.length === 0 ? (
              <p className="text-sm text-muted-foreground">No service tickets for this machine.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Engineer</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {machine.serviceTickets.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{t.id}</TableCell>
                      <TableCell>{t.subject}</TableCell>
                      <TableCell><StatusBadge status={t.priority} /></TableCell>
                      <TableCell><StatusBadge status={t.status} /></TableCell>
                      <TableCell>{t.engineer ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
