import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Star } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { EntityToolbar } from '@/components/shared/entity-toolbar'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useVendors, type Vendor } from '@/features/vendors/api'
import { VendorFormDialog } from '@/features/vendors/components/vendor-form-dialog'
import { formatCurrency } from '@/lib/utils'

export function VendorsPage() {
  const navigate = useNavigate()
  const [newOpen, setNewOpen] = useState(false)
  const { data: vendorsPage, isLoading } = useVendors({ per_page: 100 })

  const columns: ColumnDef<Vendor>[] = [
    {
      accessorKey: 'name',
      header: 'Vendor',
      cell: ({ row }) => (
        <button className="text-left font-medium hover:text-primary" onClick={() => navigate(`/vendors/${row.original.id}`)}>
          {row.original.name}
        </button>
      ),
    },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <Badge variant="outline">{row.original.category}</Badge> },
    { id: 'location', header: 'Location', accessorFn: (row) => `${row.city}, ${row.country}` },
    {
      accessorKey: 'rating',
      header: 'Rating',
      cell: ({ row }) => (
        <span className="flex items-center gap-1">
          <Star className="size-3.5 fill-warning text-warning" /> {row.original.rating}
        </span>
      ),
    },
    {
      accessorKey: 'onTimeDeliveryPct',
      header: 'On-Time Delivery',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Progress value={row.original.onTimeDeliveryPct} className="w-20" />
          <span className="text-xs text-muted-foreground">{row.original.onTimeDeliveryPct}%</span>
        </div>
      ),
    },
    { accessorKey: 'totalSpend', header: 'Total Spend', cell: ({ row }) => formatCurrency(row.original.totalSpend) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  if (isLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader
        title="Vendors"
        description="Vendor profiles, performance scorecards, and certifications."
        actions={<EntityToolbar newLabel="New Vendor" onNew={() => setNewOpen(true)} />}
      />
      <DataTable columns={columns} data={vendorsPage?.data ?? []} enableSelection searchPlaceholder="Search vendors..." />
      <VendorFormDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  )
}
