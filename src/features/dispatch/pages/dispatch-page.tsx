import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/page-header'
import { EntityToolbar } from '@/components/shared/entity-toolbar'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KpiCard } from '@/components/shared/kpi-card'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useShipments, openShipmentExportInvoice, type Shipment } from '@/features/dispatch/api'
import { ShipmentFormDialog } from '@/features/dispatch/components/shipment-form-dialog'
import { formatDate } from '@/lib/utils'
import { ApiError } from '@/lib/api-client'
import { PackageCheck, Ship, FileWarning, Truck, FileText } from 'lucide-react'

export function DispatchPage() {
  const [newOpen, setNewOpen] = useState(false)
  const [pdfLoadingId, setPdfLoadingId] = useState<string | undefined>()
  const { data: shipmentsPage, isLoading } = useShipments({ per_page: 200 })
  const queryClient = useQueryClient()
  const shipments = shipmentsPage?.data ?? []

  const inTransit = shipments.filter((s) => s.status === 'in-transit').length
  const docsPending = shipments.filter((s) => s.mode !== 'road' && !s.exportDocsReady).length
  const exportShipments = shipments.filter((s) => s.mode !== 'road').length

  async function handleGenerateInvoice(shipment: Shipment) {
    setPdfLoadingId(shipment.id)
    try {
      await openShipmentExportInvoice(shipment.id)
      // Generating the invoice also marks export_docs_ready server-side, so the
      // Pending/Ready badge needs a refetch to reflect it without a manual reload.
      await queryClient.invalidateQueries({ queryKey: ['shipments'] })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to generate export invoice')
    } finally {
      setPdfLoadingId(undefined)
    }
  }

  const columns: ColumnDef<Shipment>[] = [
    { accessorKey: 'id', header: 'Shipment #', cell: ({ row }) => <span className="font-medium">{row.original.id}</span> },
    { id: 'salesOrder', header: 'Sales Order', accessorFn: (row) => row.salesOrder?.id ?? '—' },
    { id: 'customer', header: 'Customer', accessorFn: (row) => row.salesOrder?.customer?.name ?? '—' },
    { accessorKey: 'destination', header: 'Destination', cell: ({ row }) => row.original.destination ?? '—' },
    { accessorKey: 'mode', header: 'Mode', cell: ({ row }) => <Badge variant="outline" className="capitalize">{row.original.mode}</Badge> },
    { accessorKey: 'containerNo', header: 'Container #', cell: ({ row }) => row.original.containerNo ?? '—' },
    { accessorKey: 'eta', header: 'ETA', cell: ({ row }) => (row.original.eta ? formatDate(row.original.eta) : '—') },
    {
      accessorKey: 'exportDocsReady',
      header: 'Export Docs',
      cell: ({ row }) =>
        row.original.mode === 'road' ? (
          '—'
        ) : (
          <div className="flex items-center gap-2">
            {row.original.exportDocsReady ? <Badge variant="success">Ready</Badge> : <Badge variant="warning">Pending</Badge>}
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleGenerateInvoice(row.original)}
              disabled={pdfLoadingId === row.original.id}
            >
              <FileText /> {pdfLoadingId === row.original.id ? 'Preparing…' : 'Invoice'}
            </Button>
          </div>
        ),
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  if (isLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader
        title="Dispatch"
        description="Packing lists, container planning, and shipment tracking."
        actions={<EntityToolbar newLabel="New Shipment" onNew={() => setNewOpen(true)} />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 mb-4">
        <KpiCard label="Active Shipments" value={String(shipments.length)} icon={Truck} accent="chart-1" />
        <KpiCard label="In Transit" value={String(inTransit)} icon={PackageCheck} accent="chart-2" />
        <KpiCard label="Export Shipments" value={String(exportShipments)} icon={Ship} accent="chart-3" />
        <KpiCard label="Docs Pending" value={String(docsPending)} icon={FileWarning} accent="chart-4" />
      </div>

      <DataTable columns={columns} data={shipments} searchPlaceholder="Search shipments..." />
      <ShipmentFormDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  )
}
