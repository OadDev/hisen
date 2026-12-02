import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/shared/page-header'
import { EntityToolbar } from '@/components/shared/entity-toolbar'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useInstallations, type Installation } from '@/features/installation/api'
import { InstallationFormDialog } from '@/features/installation/components/installation-form-dialog'
import { formatDate } from '@/lib/utils'
import { CheckCircle2, FileSignature } from 'lucide-react'

export function InstallationPage() {
  const navigate = useNavigate()
  const [newOpen, setNewOpen] = useState(false)
  const { data: installationsPage, isLoading } = useInstallations({ per_page: 200 })

  const columns: ColumnDef<Installation>[] = [
    {
      accessorKey: 'id',
      header: 'Job #',
      cell: ({ row }) => (
        <button className="text-left font-medium hover:text-primary" onClick={() => navigate(`/installation/${row.original.id}`)}>
          {row.original.id}
        </button>
      ),
    },
    { id: 'customer', header: 'Customer', accessorFn: (row) => row.salesOrder?.customer?.name ?? '—' },
    { id: 'engineer', header: 'Engineer', accessorFn: (row) => row.engineer?.name ?? 'Unassigned' },
    { accessorKey: 'scheduledDate', header: 'Scheduled', cell: ({ row }) => formatDate(row.original.scheduledDate) },
    {
      id: 'checklist',
      header: 'Checklist',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Progress value={(row.original.checklistDone / row.original.checklistTotal) * 100} className="w-20" />
          <span className="text-xs text-muted-foreground">{row.original.checklistDone}/{row.original.checklistTotal}</span>
        </div>
      ),
    },
    {
      id: 'signoff',
      header: 'Sign-off',
      cell: ({ row }) =>
        row.original.customerSigned ? (
          <Badge variant="success"><FileSignature className="size-3" /> Signed</Badge>
        ) : (
          <Badge variant="muted">Pending</Badge>
        ),
    },
    {
      id: 'training',
      header: 'Training',
      cell: ({ row }) => (row.original.trainingCompleted ? <Badge variant="success"><CheckCircle2 className="size-3" /> Done</Badge> : <Badge variant="muted">Pending</Badge>),
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  if (isLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader
        title="Installation"
        description="Engineer assignment, site checklists, and customer sign-off."
        actions={<EntityToolbar newLabel="Schedule Installation" onNew={() => setNewOpen(true)} />}
      />
      <DataTable columns={columns} data={installationsPage?.data ?? []} searchPlaceholder="Search installation jobs..." />
      <InstallationFormDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  )
}
