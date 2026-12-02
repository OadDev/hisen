import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Page } from '@/lib/api-client'

export type InstallationStatus = 'scheduled' | 'in-progress' | 'completed'

export interface InstallationSalesOrderRef {
  id: string
  customer: { id: string; name: string } | null
}

export interface InstallationEngineerRef {
  id: number
  name: string
}

export interface Installation {
  id: string
  salesOrder: InstallationSalesOrderRef | null
  engineer: InstallationEngineerRef | null
  scheduledDate: string
  status: InstallationStatus
  checklistDone: number
  checklistTotal: number
  customerSigned: boolean
  trainingCompleted: boolean
}

export function useInstallations(params?: { status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['installations', params],
    queryFn: () => api.get<Page<Installation>>('/installations', params),
  })
}

export function useInstallation(id: string | undefined) {
  return useQuery({
    queryKey: ['installations', id],
    queryFn: () => api.get<Installation>(`/installations/${id}`),
    enabled: !!id,
  })
}

export interface CreateInstallationInput {
  sales_order_id: number
  engineer_id?: number
  scheduled_date: string
}

export function useCreateInstallation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateInstallationInput) => api.post<Installation>('/installations', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['installations'] }),
  })
}

export interface UpdateInstallationInput {
  engineer_id?: number
  status?: InstallationStatus
  checklist_done?: number
  customer_signed?: boolean
  training_completed?: boolean
}

export function useUpdateInstallation(id: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateInstallationInput) => api.patch<Installation>(`/installations/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['installations'] })
      queryClient.invalidateQueries({ queryKey: ['installations', id] })
    },
  })
}
