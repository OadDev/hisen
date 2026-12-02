import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Page } from '@/lib/api-client'

export type ShipmentMode = 'road' | 'sea' | 'air'
export type ShipmentStatus = 'packing' | 'ready' | 'in-transit' | 'delivered'

export interface Shipment {
  id: string
  salesOrder: { id: string; customer: { id: string; name: string } | null } | null
  destination: string | null
  containerNo: string | null
  mode: ShipmentMode
  status: ShipmentStatus
  dispatchDate: string | null
  eta: string | null
  exportDocsReady: boolean
}

export function useShipments(params?: { status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['shipments', params],
    queryFn: () => api.get<Page<Shipment>>('/shipments', params),
  })
}

export interface CreateShipmentInput {
  sales_order_id: number
  destination?: string
  container_no?: string
  mode?: ShipmentMode
  dispatch_date?: string
  eta?: string
}

export function useCreateShipment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateShipmentInput) => api.post<Shipment>('/shipments', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shipments'] }),
  })
}

/** Fetches the export commercial invoice PDF and opens it in a new tab; marks export docs as ready. */
export async function openShipmentExportInvoice(id: string) {
  const blob = await api.getBlob(`/shipments/${id}/pdf`)
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
