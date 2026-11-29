import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Page } from '@/lib/api-client'
import type { StaffRef } from '@/features/crm/api'

export type QuotationStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'won' | 'lost'
export type QuotationPriority = 'low' | 'medium' | 'high'
export type DiscountApprovalStatus = 'none' | 'pending' | 'approved' | 'rejected'

/** Discounts above this percentage require sales_manager/super_admin approval. Mirrors Quotation::DISCOUNT_APPROVAL_THRESHOLD on the backend. */
export const DISCOUNT_APPROVAL_THRESHOLD = 10

export interface QuotationCustomerRef {
  id: string
  name: string
  industry: string
  currency: 'INR' | 'USD'
}

export interface QuotationLineItem {
  id: number
  productName: string
  quantity: number
  unitPrice: number
  discountPct: number
}

export interface QuotationVersion {
  version: number
  note: string | null
  updatedAt: string
  updatedBy: StaffRef | null
}

export interface Quotation {
  id: string
  customer: QuotationCustomerRef | null
  owner: StaffRef | null
  status: QuotationStatus
  priority: QuotationPriority
  watermark: boolean
  currency: 'INR' | 'USD'
  validUntil: string | null
  discountPct: number
  taxPct: number
  discountApprovalStatus: DiscountApprovalStatus
  discountApprover: StaffRef | null
  discountApprovedAt: string | null
  lineItems: QuotationLineItem[]
  versions: QuotationVersion[]
  total: number
  createdAt: string
}

export function useQuotations(params?: { status?: string; priority?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['quotations', params],
    queryFn: () => api.get<Page<Quotation>>('/quotations', params),
  })
}

export function useQuotation(id: string | undefined) {
  return useQuery({
    queryKey: ['quotations', id],
    queryFn: () => api.get<Quotation>(`/quotations/${id}`),
    enabled: !!id,
  })
}

export interface CreateQuotationLineItemInput {
  product_name: string
  quantity: number
  unit_price: number
  discount_pct?: number
}

export interface CreateQuotationInput {
  /** The customer's code (e.g. "CUS-1047") — the backend resolves it since Customer responses never expose the raw numeric id. */
  customer_id: string
  owner_id?: number
  currency?: string
  valid_until?: string
  priority?: QuotationPriority
  discount_pct?: number
  tax_pct?: number
  line_items: CreateQuotationLineItemInput[]
}

export function useCreateQuotation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateQuotationInput) => api.post<Quotation>('/quotations', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['quotations'] }),
  })
}

export function useUpdateQuotation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; status?: QuotationStatus; priority?: QuotationPriority; watermark?: boolean; discount_pct?: number; note?: string }) =>
      api.patch<Quotation>(`/quotations/${id}`, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] })
      queryClient.invalidateQueries({ queryKey: ['quotations', variables.id] })
    },
  })
}

export function useConvertQuotationToSalesOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post(`/quotations/${id}/convert`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] })
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] })
    },
  })
}

/** Emails the quotation PDF to the customer's primary contact (or a given address). */
export function useEmailQuotation() {
  return useMutation({
    mutationFn: ({ id, to }: { id: string; to?: string }) => api.post<{ message: string }>(`/quotations/${id}/email`, to ? { to } : undefined),
  })
}

export function useApproveDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post<Quotation>(`/quotations/${id}/approve-discount`),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] })
      queryClient.invalidateQueries({ queryKey: ['quotations', id] })
    },
  })
}

export function useRejectDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post<Quotation>(`/quotations/${id}/reject-discount`),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] })
      queryClient.invalidateQueries({ queryKey: ['quotations', id] })
    },
  })
}

/** Fetches the quotation PDF (auth required, so it can't be a plain link) and opens it in a new tab. */
export async function openQuotationPdf(id: string) {
  const blob = await api.getBlob(`/quotations/${id}/pdf`)
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
