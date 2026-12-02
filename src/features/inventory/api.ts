import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Page } from '@/lib/api-client'

export type WarehouseType = 'main' | 'regional' | 'bonded'

export interface Warehouse {
  id: string
  /** Numeric primary key — StockItem.warehouse_id and StockTransfer's warehouse FKs reference this, not the code above. */
  dbId: number
  name: string
  city: string | null
  type: WarehouseType
  capacityPct: number
  binLocations: number
}

export function useWarehouses(params?: { search?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['warehouses', params],
    queryFn: () => api.get<Page<Warehouse>>('/warehouses', params),
  })
}

export interface CreateWarehouseInput {
  name: string
  city?: string
  type?: WarehouseType
  capacity_pct?: number
  bin_locations?: number
}

export function useCreateWarehouse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateWarehouseInput) => api.post<Warehouse>('/warehouses', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['warehouses'] }),
  })
}

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock'

export interface StockItem {
  id: string
  sku: string
  name: string
  category: string | null
  warehouse: Warehouse | null
  binLocation: string | null
  quantity: number
  reorderLevel: number
  unit: string
  batchNumber: string | null
  agingDays: number
  status: StockStatus
}

export function useStockItems(params?: { search?: string; status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['stock-items', params],
    queryFn: () => api.get<Page<StockItem>>('/stock-items', params),
  })
}

export interface CreateStockItemInput {
  sku: string
  name: string
  category?: string
  warehouse_id: number
  bin_location?: string
  quantity?: number
  reorder_level?: number
  unit?: string
  batch_number?: string
}

export function useCreateStockItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateStockItemInput) => api.post<StockItem>('/stock-items', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock-items'] }),
  })
}

export type StockTransferStatus = 'pending' | 'in-transit' | 'completed'

export interface StockTransfer {
  id: string
  item: string
  quantity: number
  fromWarehouse: Warehouse | null
  toWarehouse: Warehouse | null
  status: StockTransferStatus
  requestedDate: string
}

export function useStockTransfers(params?: { search?: string; status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['stock-transfers', params],
    queryFn: () => api.get<Page<StockTransfer>>('/stock-transfers', params),
  })
}

export interface CreateStockTransferInput {
  item: string
  quantity: number
  from_warehouse_id: number
  to_warehouse_id: number
  requested_date: string
}

export function useCreateStockTransfer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateStockTransferInput) => api.post<StockTransfer>('/stock-transfers', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock-transfers'] }),
  })
}

export function useAdvanceStockTransfer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: StockTransferStatus }) => api.patch<StockTransfer>(`/stock-transfers/${id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock-transfers'] }),
  })
}
