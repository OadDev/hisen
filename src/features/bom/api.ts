import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api-client'

export interface BomComponent {
  id: number
  machineProductId: number
  parentId: number | null
  partNo: string
  name: string
  quantity: number
  unit: string
  unitCost: number
  supplier: string | null
  children?: BomComponent[]
}

export function useBomTree(productId: number | undefined) {
  return useQuery({
    queryKey: ['bom', productId],
    queryFn: () => api.get<BomComponent[]>('/bom', { product_id: productId }),
    enabled: !!productId,
  })
}

export interface CreateBomComponentInput {
  machine_product_id: number
  parent_id?: number
  part_no: string
  name: string
  quantity?: number
  unit?: string
  unit_cost?: number
  supplier?: string
}

export function useCreateBomComponent(productId: number | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateBomComponentInput) => api.post<BomComponent>('/bom', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bom', productId] }),
  })
}

export function useUpdateBomComponent(productId: number | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number; quantity?: number; unit_cost?: number; part_no?: string; name?: string; supplier?: string }) =>
      api.patch<BomComponent>(`/bom/${id}`, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bom', productId] }),
  })
}

export function useDeleteBomComponent(productId: number | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/bom/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bom', productId] }),
  })
}
