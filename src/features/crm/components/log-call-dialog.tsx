import { useState } from 'react'
import { toast } from 'sonner'
import { Phone } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CALL_OUTCOMES, useAddCallLog, type CallOutcome, type CallType } from '@/features/crm/api'
import { ApiError } from '@/lib/api-client'

function toLocalDateTimeInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function LogCallDialog({ open, onOpenChange, leadId }: { open: boolean; onOpenChange: (open: boolean) => void; leadId: string | undefined }) {
  const [callType, setCallType] = useState<CallType>('outgoing')
  const [occurredAt, setOccurredAt] = useState(() => toLocalDateTimeInput(new Date()))
  const [durationMinutes, setDurationMinutes] = useState('')
  const [notes, setNotes] = useState('')
  const [outcome, setOutcome] = useState<CallOutcome | ''>('')
  const [nextFollowUp, setNextFollowUp] = useState('')

  const addCallLog = useAddCallLog(leadId)

  function reset() {
    setCallType('outgoing')
    setOccurredAt(toLocalDateTimeInput(new Date()))
    setDurationMinutes('')
    setNotes('')
    setOutcome('')
    setNextFollowUp('')
  }

  async function handleSave() {
    if (!outcome) {
      toast.error('Select a call outcome')
      return
    }
    try {
      await addCallLog.mutateAsync({
        call_type: callType,
        occurred_at: occurredAt,
        duration_minutes: durationMinutes ? Number(durationMinutes) : undefined,
        notes: notes || undefined,
        outcome,
        next_follow_up: nextFollowUp || undefined,
      })
      toast.success('Call logged')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to log call')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Phone className="size-5" /> Log a Call</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Call Type</Label>
            <Select value={callType} onValueChange={(v) => setCallType(v as CallType)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="outgoing">Outgoing</SelectItem>
                <SelectItem value="incoming">Incoming</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Date &amp; Time</Label>
            <Input type="datetime-local" value={occurredAt} onChange={(e) => setOccurredAt(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Duration (minutes)</Label>
            <Input type="number" min={0} placeholder="5" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Call Outcome</Label>
            <Select value={outcome} onValueChange={(v) => setOutcome(v as CallOutcome)}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select outcome" /></SelectTrigger>
              <SelectContent>
                {CALL_OUTCOMES.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Discussion Notes</Label>
          <Textarea placeholder="What was discussed on the call..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Next Follow-up (optional)</Label>
          <Input type="datetime-local" value={nextFollowUp} onChange={(e) => setNextFollowUp(e.target.value)} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={addCallLog.isPending}>{addCallLog.isPending ? 'Saving…' : 'Save Call Log'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
