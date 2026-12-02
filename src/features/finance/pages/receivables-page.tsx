import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/shared/page-header'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { KpiCard } from '@/components/shared/kpi-card'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useInvoices, type Invoice } from '@/features/finance/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Receipt, AlertTriangle, CheckCircle2 } from 'lucide-react'

export function ReceivablesPage() {
  const { data: invoicesPage, isLoading } = useInvoices({ per_page: 200 })
  const invoices = invoicesPage?.data ?? []

  const outstanding = useMemo(() => invoices.filter((i) => i.status !== 'paid'), [invoices])
  const totalOutstanding = outstanding.reduce((sum, i) => sum + (i.amount - i.amountPaid), 0)
  const totalCollected = invoices.reduce((sum, i) => sum + i.amountPaid, 0)
  const overdue = invoices.filter((i) => i.status === 'overdue')

  const columns: ColumnDef<Invoice>[] = [
    { accessorKey: 'id', header: 'Invoice #' },
    { accessorKey: 'customerName', header: 'Customer' },
    { id: 'balance', header: 'Balance Due', accessorFn: (row) => row.amount - row.amountPaid, cell: ({ row }) => formatCurrency(row.original.amount - row.original.amountPaid, row.original.currency) },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  if (isLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader title="Receivables" description="Outstanding customer balances and aging." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-4">
        <KpiCard label="Total Outstanding" value={formatCurrency(totalOutstanding)} icon={Receipt} accent="chart-2" />
        <KpiCard label="Overdue Invoices" value={String(overdue.length)} icon={AlertTriangle} accent="chart-4" />
        <KpiCard label="Total Collected" value={formatCurrency(totalCollected)} icon={CheckCircle2} accent="chart-1" />
      </div>

      <DataTable columns={columns} data={outstanding} searchPlaceholder="Search receivables..." />
    </div>
  )
}
