import { useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/shared/page-header'
import { EntityToolbar } from '@/components/shared/entity-toolbar'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { KpiCard } from '@/components/shared/kpi-card'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { usePayables, type Payable } from '@/features/finance/api'
import { PayableFormDialog } from '@/features/finance/components/payable-form-dialog'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Wallet, AlertTriangle } from 'lucide-react'

export function PayablesPage() {
  const [newOpen, setNewOpen] = useState(false)
  const { data: payablesPage, isLoading } = usePayables({ per_page: 200 })
  const payables = payablesPage?.data ?? []

  const totalDue = payables.filter((p) => p.status !== 'paid').reduce((sum, p) => sum + p.amount, 0)
  const overdue = payables.filter((p) => p.status === 'overdue').length

  const columns: ColumnDef<Payable>[] = [
    { accessorKey: 'id', header: 'Payment #' },
    { accessorKey: 'vendorName', header: 'Vendor' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => formatCurrency(row.original.amount) },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  if (isLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader
        title="Payables"
        description="Vendor payment obligations and due dates."
        actions={<EntityToolbar newLabel="Record Payment" onNew={() => setNewOpen(true)} />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-4">
        <KpiCard label="Total Payable" value={formatCurrency(totalDue)} icon={Wallet} accent="chart-2" />
        <KpiCard label="Overdue Payments" value={String(overdue)} icon={AlertTriangle} accent="chart-4" />
      </div>

      <DataTable columns={columns} data={payables} searchPlaceholder="Search payables..." />
      <PayableFormDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  )
}
