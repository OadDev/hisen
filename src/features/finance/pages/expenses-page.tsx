import { useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/shared/page-header'
import { EntityToolbar } from '@/components/shared/entity-toolbar'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { Badge } from '@/components/ui/badge'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useExpenses, type Expense } from '@/features/finance/api'
import { ExpenseFormDialog } from '@/features/finance/components/expense-form-dialog'
import { formatCurrency, formatDate } from '@/lib/utils'

export function ExpensesPage() {
  const [newOpen, setNewOpen] = useState(false)
  const { data: expensesPage, isLoading } = useExpenses({ per_page: 200 })

  const columns: ColumnDef<Expense>[] = [
    { accessorKey: 'id', header: 'Expense #' },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <Badge variant="outline">{row.original.category}</Badge> },
    { accessorKey: 'description', header: 'Description', cell: ({ row }) => row.original.description ?? '—' },
    { id: 'submittedBy', header: 'Submitted By', accessorFn: (row) => row.submittedBy?.name ?? '—' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => formatCurrency(row.original.amount) },
    { accessorKey: 'expenseDate', header: 'Date', cell: ({ row }) => formatDate(row.original.expenseDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  if (isLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader
        title="Expenses"
        description="Operational and field expense claims across departments."
        actions={<EntityToolbar newLabel="New Expense" onNew={() => setNewOpen(true)} />}
      />
      <DataTable columns={columns} data={expensesPage?.data ?? []} enableSelection searchPlaceholder="Search expenses..." />
      <ExpenseFormDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  )
}
