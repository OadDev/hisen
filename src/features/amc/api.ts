import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Page } from '@/lib/api-client'

export type AmcStatus = 'active' | 'expiring-soon' | 'expired'
export type AmcVisitStatus = 'scheduled' | 'completed' | 'missed'

export interface AmcEngineerRef {
  id: number
  name: string
}

export interface AmcContract {
  id: string
  customer: { id: string; name: string } | null
  machine: string
  serialNumber: string
  startDate: string
  endDate: string
  visitsPerYear: number
  visitsCompleted: number
  value: number
  status: AmcStatus
  assignedEngineer: AmcEngineerRef | null
}

export interface AmcVisit {
  id: number
  scheduledDate: string
  completedDate: string | null
  status: AmcVisitStatus
  notes: string | null
  engineer: AmcEngineerRef | null
}

export interface AmcContractDetail extends AmcContract {
  visits: AmcVisit[]
}

export function useAmcContracts(params?: { search?: string; status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['amc-contracts', params],
    queryFn: () => api.get<Page<AmcContract>>('/amc-contracts', params),
  })
}

export function useAmcContract(id: string | undefined) {
  return useQuery({
    queryKey: ['amc-contracts', id],
    queryFn: () => api.get<AmcContractDetail>(`/amc-contracts/${id}`),
    enabled: !!id,
  })
}

export interface CreateAmcContractInput {
  customer_id: string
  machine: string
  serial_number: string
  start_date: string
  end_date: string
  visits_per_year?: number
  value?: number
  assigned_engineer_id?: number
}

export function useCreateAmcContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateAmcContractInput) => api.post<AmcContract>('/amc-contracts', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['amc-contracts'] }),
  })
}

export function useScheduleAmcVisit(contractId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { scheduled_date: string; engineer_id?: number; notes?: string }) =>
      api.post<AmcVisit>(`/amc-contracts/${contractId}/visits`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['amc-contracts', contractId] }),
  })
}

export function useUpdateAmcVisit(contractId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number; status: AmcVisitStatus; notes?: string }) => api.patch<AmcVisit>(`/amc-visits/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amc-contracts', contractId] })
      queryClient.invalidateQueries({ queryKey: ['amc-contracts'] })
    },
  })
}
