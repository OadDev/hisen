import { useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/page-header'
import { EntityToolbar } from '@/components/shared/entity-toolbar'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useAdvanceStockTransfer, useStockTransfers, type StockTransfer, type StockTransferStatus } from '@/features/inventory/api'
import { StockTransferFormDialog } from '@/features/inventory/components/stock-transfer-form-dialog'
import { formatDate } from '@/lib/utils'
import { ApiError } from '@/lib/api-client'

const NEXT_STATUS: Partial<Record<StockTransferStatus, StockTransferStatus>> = {
  pending: 'in-transit',
  'in-transit': 'completed',
}

const NEXT_LABEL: Record<StockTransferStatus, string> = {
  pending: 'Mark In-Transit',
  'in-transit': 'Mark Completed',
  completed: '',
}

export function StockTransfersPage() {
  const [newOpen, setNewOpen] = useState(false)
  const { data: transfersPage, isLoading } = useStockTransfers({ per_page: 200 })
  const advanceTransfer = useAdvanceStockTransfer()

  async function handleAdvance(transfer: StockTransfer) {
    const next = NEXT_STATUS[transfer.status]
    if (!next) return
    try {
      await advanceTransfer.mutateAsync({ id: transfer.id, status: next })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update transfer')
    }
  }

  const columns: ColumnDef<StockTransfer>[] = [
    { accessorKey: 'id', header: 'Transfer #', cell: ({ row }) => <span className="font-medium">{row.original.id}</span> },
    { accessorKey: 'item', header: 'Item' },
    { accessorKey: 'quantity', header: 'Qty' },
    {
      id: 'route',
      header: 'Route',
      cell: ({ row }) => (
        <span className="flex items-center gap-1.5 text-sm">
          {row.original.fromWarehouse?.name ?? '—'} <ArrowRight className="size-3.5 text-muted-foreground" /> {row.original.toWarehouse?.name ?? '—'}
        </span>
      ),
    },
    { accessorKey: 'requestedDate', header: 'Requested', cell: ({ row }) => formatDate(row.original.requestedDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const next = NEXT_STATUS[row.original.status]
        if (!next) return null
        return (
          <Button size="sm" variant="outline" onClick={() => handleAdvance(row.original)} disabled={advanceTransfer.isPending}>
            {NEXT_LABEL[row.original.status]}
          </Button>
        )
      },
    },
  ]

  if (isLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader
        title="Stock Transfers"
        description="Inter-warehouse transfer requests and shipment tracking."
        actions={<EntityToolbar newLabel="New Transfer" onNew={() => setNewOpen(true)} />}
      />
      <DataTable columns={columns} data={transfersPage?.data ?? []} searchPlaceholder="Search transfers..." />
      <StockTransferFormDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  )
}
