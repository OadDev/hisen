import { useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/shared/page-header'
import { EntityToolbar } from '@/components/shared/entity-toolbar'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { Badge } from '@/components/ui/badge'
import { KpiCard } from '@/components/shared/kpi-card'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useStockItems, useWarehouses, type StockItem } from '@/features/inventory/api'
import { StockItemFormDialog } from '@/features/inventory/components/stock-item-form-dialog'
import { Boxes, AlertTriangle, PackageX, Warehouse as WarehouseIcon } from 'lucide-react'

export function StockItemsPage() {
  const [newOpen, setNewOpen] = useState(false)
  const { data: stockItemsPage, isLoading } = useStockItems({ per_page: 200 })
  const { data: warehousesPage } = useWarehouses({ per_page: 100 })

  const stockItems = stockItemsPage?.data ?? []
  const lowStock = stockItems.filter((s) => s.status === 'low_stock').length
  const outOfStock = stockItems.filter((s) => s.status === 'out_of_stock').length

  const columns: ColumnDef<StockItem>[] = [
    { accessorKey: 'name', header: 'Item', cell: ({ row }) => <div><p className="font-medium">{row.original.name}</p><p className="text-xs text-muted-foreground">{row.original.sku}</p></div> },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => row.original.category ? <Badge variant="outline">{row.original.category}</Badge> : '—' },
    { id: 'warehouse', header: 'Warehouse', accessorFn: (row) => row.warehouse?.name ?? '—' },
    { accessorKey: 'binLocation', header: 'Bin', cell: ({ row }) => row.original.binLocation ?? '—' },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ row }) => `${row.original.quantity} ${row.original.unit}` },
    { accessorKey: 'reorderLevel', header: 'Reorder Level' },
    { accessorKey: 'agingDays', header: 'Aging', cell: ({ row }) => `${row.original.agingDays}d` },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  if (isLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader
        title="Stock Items"
        description="Real-time inventory across all warehouses with batch and bin tracking."
        actions={<EntityToolbar newLabel="New Stock Entry" onNew={() => setNewOpen(true)} />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 mb-4">
        <KpiCard label="Total SKUs" value={String(stockItems.length)} icon={Boxes} accent="chart-1" />
        <KpiCard label="Low Stock" value={String(lowStock)} icon={AlertTriangle} accent="chart-4" />
        <KpiCard label="Out of Stock" value={String(outOfStock)} icon={PackageX} accent="chart-2" />
        <KpiCard label="Warehouses" value={String(warehousesPage?.data.length ?? 0)} icon={WarehouseIcon} accent="chart-3" />
      </div>

      <DataTable columns={columns} data={stockItems} enableSelection searchPlaceholder="Search stock items..." />
      <StockItemFormDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  )
}
