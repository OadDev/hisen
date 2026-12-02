import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Page } from '@/lib/api-client'

export type LeadSource = 'Website' | 'WhatsApp' | 'Trade Show' | 'Alibaba' | 'Made-in-China' | 'Email' | 'Referral' | 'Sales Executive'
export type LeadStage = 'Lead' | 'Discussion' | 'Technical Proposal' | 'Quotation' | 'Negotiation' | 'Advance' | 'Won' | 'Lost'

export interface StaffRef {
  id: number
  name: string
  email: string
  role: string
}

/** Minimal, read-only staff listing (no email/phone) for "assign to" dropdowns — open to any authenticated user, unlike the admin-only /users endpoint. */
export interface StaffDirectoryEntry {
  id: number
  name: string
  role: string
}

export function useStaffDirectory(params?: { role?: string }) {
  return useQuery({
    queryKey: ['staff', params],
    queryFn: () => api.get<StaffDirectoryEntry[]>('/staff', params),
  })
}

export interface LeadActivity {
  id: number
  type: 'call' | 'meeting' | 'email' | 'whatsapp' | 'note' | 'stage-change'
  title: string
  description: string | null
  occurredAt: string
  actor: StaffRef | null
}

export type CallType = 'incoming' | 'outgoing'
export type CallOutcome =
  | 'interested'
  | 'follow-up-required'
  | 'quotation-sent'
  | 'order-confirmed'
  | 'complaint-registered'
  | 'service-scheduled'
  | 'closed'

export const CALL_OUTCOMES: { value: CallOutcome; label: string }[] = [
  { value: 'interested', label: 'Interested' },
  { value: 'follow-up-required', label: 'Follow-up Required' },
  { value: 'quotation-sent', label: 'Quotation Sent' },
  { value: 'order-confirmed', label: 'Order Confirmed' },
  { value: 'complaint-registered', label: 'Complaint Registered' },
  { value: 'service-scheduled', label: 'Service Scheduled' },
  { value: 'closed', label: 'Closed' },
]

export interface CallLog {
  id: number
  callType: CallType
  occurredAt: string
  durationMinutes: number | null
  notes: string | null
  outcome: CallOutcome
  nextFollowUp: string | null
  creator: StaffRef | null
}

export type MeetingStatus = 'scheduled' | 'completed' | 'cancelled'

export interface Meeting {
  id: number
  title: string
  scheduledAt: string
  meetingLink: string | null
  notes: string | null
  status: MeetingStatus
  creator: StaffRef | null
}

export interface Lead {
  id: string
  company: string
  contactName: string
  email: string | null
  phone: string | null
  country: string | null
  source: LeadSource
  interestedProduct: string | null
  estimatedValue: number
  stage: LeadStage
  owner: StaffRef | null
  lostReason: string | null
  nextFollowUp: string | null
  createdAt: string
  activities?: LeadActivity[]
  callLogs?: CallLog[]
  meetings?: Meeting[]
}

export function useLeads(params?: { search?: string; source?: string; stage?: string; per_page?: number }) {
  return useQuery({
    queryKey: ['leads', params],
    queryFn: () => api.get<Page<Lead>>('/leads', params),
  })
}

export function useLead(id: string | undefined) {
  return useQuery({
    queryKey: ['leads', id],
    queryFn: () => api.get<Lead>(`/leads/${id}`),
    enabled: !!id,
  })
}

export interface CreateLeadInput {
  company: string
  contact_name: string
  email: string
  phone: string
  source: string
  interested_product: string
  estimated_value: number
}

export function useCreateLead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateLeadInput) => api.post<Lead>('/leads', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads'] }),
  })
}

export function useUpdateLeadStage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: LeadStage }) => api.patch<Lead>(`/leads/${id}`, { stage }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads'] }),
  })
}

export function useAddLeadActivity(id: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { type: string; title: string; description?: string }) => api.post<LeadActivity>(`/leads/${id}/activities`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads', id] }),
  })
}

export interface AddCallLogInput {
  call_type: CallType
  occurred_at: string
  duration_minutes?: number
  notes?: string
  outcome: CallOutcome
  next_follow_up?: string
}

export function useAddCallLog(id: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: AddCallLogInput) => api.post<CallLog>(`/leads/${id}/call-logs`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads', id] }),
  })
}

export interface ScheduleMeetingInput {
  title: string
  scheduled_at: string
  meeting_link?: string
  notes?: string
}

export function useScheduleMeeting(id: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ScheduleMeetingInput) => api.post<Meeting>(`/leads/${id}/meetings`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads', id] }),
  })
}

export function useUpdateMeetingStatus(id: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ meetingId, status }: { meetingId: number; status: MeetingStatus }) =>
      api.patch<Meeting>(`/leads/${id}/meetings/${meetingId}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads', id] }),
  })
}
