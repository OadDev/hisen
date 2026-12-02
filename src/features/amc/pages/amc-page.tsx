import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/shared/page-header'
import { EntityToolbar } from '@/components/shared/entity-toolbar'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { KpiCard } from '@/components/shared/kpi-card'
import { Progress } from '@/components/ui/progress'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useAmcContracts, type AmcContract } from '@/features/amc/api'
import { AmcFormDialog } from '@/features/amc/components/amc-form-dialog'
import { formatCurrency, formatDate } from '@/lib/utils'
import { ShieldCheck, AlertTriangle, IndianRupee, CalendarClock } from 'lucide-react'

export function AmcPage() {
  const navigate = useNavigate()
  const [newOpen, setNewOpen] = useState(false)
  const { data: contractsPage, isLoading } = useAmcContracts({ per_page: 200 })
  const contracts = contractsPage?.data ?? []

  const active = contracts.filter((c) => c.status === 'active').length
  const expiringSoon = contracts.filter((c) => c.status === 'expiring-soon').length
  // AMC value is a decimal-cast column, so the API returns it as a numeric string
  // (e.g. "251906.00") -- coerce before summing or the `+` chain string-concatenates.
  const totalValue = contracts.reduce((sum, c) => sum + Number(c.value), 0)
  const visitsThisPeriod = contracts.reduce((sum, c) => sum + c.visitsCompleted, 0)

  const columns: ColumnDef<AmcContract>[] = [
    {
      accessorKey: 'id',
      header: 'Contract #',
      cell: ({ row }) => (
        <button className="text-left font-medium hover:text-primary" onClick={() => navigate(`/amc/${row.original.id}`)}>
          {row.original.id}
        </button>
      ),
    },
    { id: 'customer', header: 'Customer', accessorFn: (row) => row.customer?.name ?? '—' },
    { accessorKey: 'machine', header: 'Machine' },
    { accessorKey: 'serialNumber', header: 'Serial No.', cell: ({ row }) => <span className="font-mono text-xs">{row.original.serialNumber}</span> },
    { id: 'engineer', header: 'Engineer', accessorFn: (row) => row.assignedEngineer?.name ?? 'Unassigned' },
    {
      id: 'visits',
      header: 'Visits Completed',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Progress value={(row.original.visitsCompleted / row.original.visitsPerYear) * 100} className="w-20" />
          <span className="text-xs text-muted-foreground">{row.original.visitsCompleted}/{row.original.visitsPerYear}</span>
        </div>
      ),
    },
    { accessorKey: 'endDate', header: 'Expires On', cell: ({ row }) => formatDate(row.original.endDate) },
    { accessorKey: 'value', header: 'Contract Value', cell: ({ row }) => formatCurrency(row.original.value) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  if (isLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader
        title="Annual Maintenance Contracts"
        description="AMC renewals, preventive maintenance schedule, and coverage value."
        actions={<EntityToolbar newLabel="New AMC" onNew={() => setNewOpen(true)} />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 mb-4">
        <KpiCard label="Active Contracts" value={String(active)} icon={ShieldCheck} accent="chart-1" />
        <KpiCard label="Expiring Soon" value={String(expiringSoon)} icon={AlertTriangle} accent="chart-4" />
        <KpiCard label="Total AMC Value" value={formatCurrency(totalValue)} icon={IndianRupee} accent="chart-2" />
        <KpiCard label="Visits Completed" value={String(visitsThisPeriod)} icon={CalendarClock} accent="chart-3" />
      </div>

      <DataTable columns={columns} data={contracts} searchPlaceholder="Search AMC contracts..." />
      <AmcFormDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  )
}
