import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useSalesOrders } from '@/features/sales-orders/api'
import { useStaffDirectory } from '@/features/crm/api'
import { useCreateInstallation } from '@/features/installation/api'
import { ApiError } from '@/lib/api-client'

export function InstallationFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [salesOrderId, setSalesOrderId] = useState('')
  const [engineerId, setEngineerId] = useState('')
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10))

  const { data: salesOrdersPage } = useSalesOrders({ per_page: 100 })
  const salesOrders = salesOrdersPage?.data ?? []
  const { data: engineers } = useStaffDirectory({ role: 'field_service_engineer' })
  const createInstallation = useCreateInstallation()

  function reset() {
    setSalesOrderId('')
    setEngineerId('')
    setScheduledDate(new Date().toISOString().slice(0, 10))
  }

  async function handleSave() {
    if (!salesOrderId) {
      toast.error('Select a sales order')
      return
    }
    const order = salesOrders.find((o) => o.id === salesOrderId)
    if (!order) {
      toast.error('Select a valid sales order')
      return
    }
    try {
      await createInstallation.mutateAsync({
        sales_order_id: order.dbId,
        engineer_id: engineerId ? Number(engineerId) : undefined,
        scheduled_date: scheduledDate,
      })
      toast.success('Installation scheduled')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to schedule installation')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule Installation</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label>Sales Order</Label>
          <Select value={salesOrderId} onValueChange={setSalesOrderId}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select sales order" /></SelectTrigger>
            <SelectContent>
              {salesOrders.map((o) => (
                <SelectItem key={o.id} value={o.id}>{o.id} · {o.customer?.name ?? 'Unknown customer'}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Engineer (optional)</Label>
          <Select value={engineerId} onValueChange={setEngineerId}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Assign engineer" /></SelectTrigger>
            <SelectContent>
              {(engineers ?? []).map((e) => (
                <SelectItem key={e.id} value={String(e.id)}>{e.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Scheduled Date</Label>
          <Input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={createInstallation.isPending}>{createInstallation.isPending ? 'Saving…' : 'Schedule Installation'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
