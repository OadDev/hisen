import { useState } from 'react'
import { toast } from 'sonner'
import { Calendar } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useScheduleMeeting } from '@/features/crm/api'
import { ApiError } from '@/lib/api-client'

function toLocalDateTimeInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function ScheduleMeetingDialog({ open, onOpenChange, leadId }: { open: boolean; onOpenChange: (open: boolean) => void; leadId: string | undefined }) {
  const [title, setTitle] = useState('')
  const [scheduledAt, setScheduledAt] = useState(() => toLocalDateTimeInput(new Date(Date.now() + 60 * 60 * 1000)))
  const [meetingLink, setMeetingLink] = useState('')
  const [notes, setNotes] = useState('')

  const scheduleMeeting = useScheduleMeeting(leadId)

  function reset() {
    setTitle('')
    setScheduledAt(toLocalDateTimeInput(new Date(Date.now() + 60 * 60 * 1000)))
    setMeetingLink('')
    setNotes('')
  }

  async function handleSave() {
    if (!title.trim()) {
      toast.error('Give the meeting a title')
      return
    }
    try {
      await scheduleMeeting.mutateAsync({
        title,
        scheduled_at: scheduledAt,
        meeting_link: meetingLink || undefined,
        notes: notes || undefined,
      })
      toast.success('Meeting scheduled')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to schedule meeting')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Calendar className="size-5" /> Schedule Meeting</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label>Title</Label>
          <Input placeholder="Requirement discussion" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Date &amp; Time</Label>
          <Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Meeting Link (optional)</Label>
          <Input placeholder="https://meet.google.com/..." value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Agenda / Notes (optional)</Label>
          <Textarea placeholder="What to cover in this meeting..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={scheduleMeeting.isPending}>{scheduleMeeting.isPending ? 'Scheduling…' : 'Schedule Meeting'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
