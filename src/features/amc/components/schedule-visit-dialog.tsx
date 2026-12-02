import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useStaffDirectory } from '@/features/crm/api'
import { useScheduleAmcVisit } from '@/features/amc/api'
import { ApiError } from '@/lib/api-client'

export function ScheduleVisitDialog({ open, onOpenChange, contractId }: { open: boolean; onOpenChange: (open: boolean) => void; contractId: string | undefined }) {
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [engineerId, setEngineerId] = useState('')
  const [notes, setNotes] = useState('')

  const { data: engineers } = useStaffDirectory({ role: 'field_service_engineer' })
  const scheduleVisit = useScheduleAmcVisit(contractId)

  function reset() {
    setScheduledDate(new Date().toISOString().slice(0, 10))
    setEngineerId('')
    setNotes('')
  }

  async function handleSave() {
    try {
      await scheduleVisit.mutateAsync({
        scheduled_date: scheduledDate,
        engineer_id: engineerId ? Number(engineerId) : undefined,
        notes: notes || undefined,
      })
      toast.success('Visit scheduled')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to schedule visit')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule Maintenance Visit</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Visit Date</Label>
            <Input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Engineer</Label>
            <Select value={engineerId} onValueChange={setEngineerId}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Assign" /></SelectTrigger>
              <SelectContent>
                {(engineers ?? []).map((e) => (
                  <SelectItem key={e.id} value={String(e.id)}>{e.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Notes (optional)</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What to check during this visit..." rows={3} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={scheduleVisit.isPending}>{scheduleVisit.isPending ? 'Saving…' : 'Schedule Visit'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
