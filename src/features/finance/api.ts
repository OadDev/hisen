import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Page } from '@/lib/api-client'

export type InvoiceStatus = 'paid' | 'partially-paid' | 'pending' | 'overdue'

export interface Invoice {
  id: string
  salesOrder: { id: string; dbId: number } | null
  customerName: string
  amount: number
  amountPaid: number
  currency: 'INR' | 'USD'
  issuedDate: string
  dueDate: string
  status: InvoiceStatus
  createdAt: string
}

/** amount/amountPaid arrive from Laravel's decimal cast as numeric strings — coerce to real numbers. */
function normalize(invoice: Invoice): Invoice {
  return { ...invoice, amount: Number(invoice.amount), amountPaid: Number(invoice.amountPaid) }
}

export function useInvoices(params?: { search?: string; status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['invoices', params],
    queryFn: async () => {
      const page = await api.get<Page<Invoice>>('/invoices', params)
      return { ...page, data: page.data.map(normalize) }
    },
  })
}

export interface CreateInvoiceInput {
  customer_name: string
  amount: number
  amount_paid?: number
  currency?: string
  issued_date: string
  due_date: string
  status?: InvoiceStatus
}

export function useCreateInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateInvoiceInput) => api.post<Invoice>('/invoices', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['invoices'] }),
  })
}

export type ExpenseStatus = 'pending' | 'approved' | 'reimbursed'

export interface Expense {
  id: string
  category: string
  description: string | null
  amount: number
  expenseDate: string
  status: ExpenseStatus
  submittedBy: { id: number; name: string } | null
}

function normalizeExpense(expense: Expense): Expense {
  return { ...expense, amount: Number(expense.amount) }
}

export function useExpenses(params?: { search?: string; status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['expenses', params],
    queryFn: async () => {
      const page = await api.get<Page<Expense>>('/expenses', params)
      return { ...page, data: page.data.map(normalizeExpense) }
    },
  })
}

export interface CreateExpenseInput {
  category: string
  description?: string
  amount: number
  expense_date: string
}

export function useCreateExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateExpenseInput) => api.post<Expense>('/expenses', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  })
}

export type PayableStatus = 'pending' | 'paid' | 'overdue'

export interface Payable {
  id: string
  vendorName: string
  amount: number
  dueDate: string
  status: PayableStatus
}

function normalizePayable(payable: Payable): Payable {
  return { ...payable, amount: Number(payable.amount) }
}

export function usePayables(params?: { search?: string; status?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['payables', params],
    queryFn: async () => {
      const page = await api.get<Page<Payable>>('/payables', params)
      return { ...page, data: page.data.map(normalizePayable) }
    },
  })
}

export interface CreatePayableInput {
  vendor_id?: number
  vendor_name: string
  amount: number
  due_date: string
}

export function useCreatePayable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreatePayableInput) => api.post<Payable>('/payables', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['payables'] }),
  })
}
