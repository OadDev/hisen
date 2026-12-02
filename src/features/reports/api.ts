import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api-client'

export interface MonthlyValue {
  month: string
  value: number
}

export interface TopCustomer {
  name: string
  value: number
}

export interface ServiceTicketTrendPoint {
  month: string
  opened: number
  resolved: number
}

export interface CashFlowPoint {
  month: string
  inflow: number
  outflow: number
}

export interface StockByCategory {
  category: string
  quantity: number
}

export interface ReportsOverview {
  revenueTrend: MonthlyValue[]
  topCustomersByRevenue: TopCustomer[]
  productionOutput: MonthlyValue[]
  purchaseSpend: MonthlyValue[]
  serviceTickets: ServiceTicketTrendPoint[]
  cashFlow: CashFlowPoint[]
  stockByCategory: StockByCategory[]
}

export function useReportsOverview() {
  return useQuery({
    queryKey: ['reports', 'overview'],
    queryFn: () => api.get<ReportsOverview>('/reports/overview'),
  })
}
