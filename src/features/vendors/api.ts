import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Page } from '@/lib/api-client'

export type VendorStatus = 'active' | 'inactive' | 'blacklisted'

export interface Vendor {
  id: string
  /** Numeric primary key — PurchaseOrder.vendor_id is a FK to this, not to the code above. */
  dbId: number
  name: string
  category: string | null
  city: string | null
  country: string | null
  rating: number
  onTimeDeliveryPct: number
  qualityScore: number
  leadTimeDays: number
  certifications: string[] | null
  totalOrders: number
  totalSpend: number
  status: VendorStatus
  createdAt: string
}

export function useVendors(params?: { search?: string; status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['vendors', params],
    queryFn: () => api.get<Page<Vendor>>('/vendors', params),
  })
}

export function useVendor(id: string | undefined) {
  return useQuery({
    queryKey: ['vendors', id],
    queryFn: () => api.get<Vendor>(`/vendors/${id}`),
    enabled: !!id,
  })
}

export interface CreateVendorInput {
  name: string
  category?: string
  city?: string
  country?: string
  rating?: number
  status?: VendorStatus
}

export function useCreateVendor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateVendorInput) => api.post<Vendor>('/vendors', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vendors'] }),
  })
}

export interface VendorPurchaseOrder {
  id: string
  item: string
  quantity: number
  unitPrice: number
  totalValue: number
  status: string
  orderDate: string
  expectedDelivery: string | null
}

export function useVendorPurchaseOrders(vendorDbId: number | undefined) {
  return useQuery({
    queryKey: ['purchase-orders', { vendor_id: vendorDbId }],
    queryFn: () => api.get<Page<VendorPurchaseOrder>>('/purchase-orders', { vendor_id: vendorDbId, per_page: 50 }),
    enabled: !!vendorDbId,
  })
}
