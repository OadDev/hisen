import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Page } from '@/lib/api-client'
import type { CustomerAmcContractSummary, CustomerServiceTicketSummary } from '@/features/customers/api'

export type MachineStatus = 'operational' | 'under-service' | 'decommissioned'

export interface MachineCustomerRef {
  id: string
  name: string
}

export interface TrackedMachine {
  id: number
  productName: string
  serialNumber: string
  installedOn: string
  warrantyEndsOn: string | null
  amcActive: boolean
  status: MachineStatus
  customer: MachineCustomerRef | null
}

export interface TrackedMachineDetail extends TrackedMachine {
  amcContracts: CustomerAmcContractSummary[]
  serviceTickets: CustomerServiceTicketSummary[]
}

export function useTrackedMachines(params?: { search?: string; status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['installed-machines', params],
    queryFn: () => api.get<Page<TrackedMachine>>('/installed-machines', params),
  })
}

export function useTrackedMachine(id: number | undefined) {
  return useQuery({
    queryKey: ['installed-machines', id],
    queryFn: () => api.get<TrackedMachineDetail>(`/installed-machines/${id}`),
    enabled: !!id,
  })
}

export interface RegisterMachineInput {
  customer_id: string
  product_name: string
  serial_number: string
  installed_on: string
  warranty_ends_on: string
  status?: MachineStatus
}

export function useRegisterMachine() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RegisterMachineInput) => api.post<TrackedMachine>('/installed-machines', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['installed-machines'] }),
  })
}
