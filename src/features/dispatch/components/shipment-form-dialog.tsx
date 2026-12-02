import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useSalesOrders } from '@/features/sales-orders/api'
import { useCreateShipment, type ShipmentMode } from '@/features/dispatch/api'
import { ApiError } from '@/lib/api-client'

export function ShipmentFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [salesOrderId, setSalesOrderId] = useState('')
  const [destination, setDestination] = useState('')
  const [containerNo, setContainerNo] = useState('')
  const [mode, setMode] = useState<ShipmentMode>('road')
  const [eta, setEta] = useState('')

  const { data: salesOrdersPage } = useSalesOrders({ per_page: 100 })
  const salesOrders = salesOrdersPage?.data ?? []
  const createShipment = useCreateShipment()

  function reset() {
    setSalesOrderId('')
    setDestination('')
    setContainerNo('')
    setMode('road')
    setEta('')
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
      await createShipment.mutateAsync({
        sales_order_id: order.dbId,
        destination: destination || undefined,
        container_no: containerNo || undefined,
        mode,
        eta: eta || undefined,
      })
      toast.success('Shipment created')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create shipment')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Shipment</DialogTitle>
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

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Destination</Label>
            <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Jebel Ali, UAE" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Mode</Label>
            <Select value={mode} onValueChange={(v) => setMode(v as ShipmentMode)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="road">Road</SelectItem>
                <SelectItem value="sea">Sea</SelectItem>
                <SelectItem value="air">Air</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Container No. (optional)</Label>
            <Input value={containerNo} onChange={(e) => setContainerNo(e.target.value)} placeholder="MSKU1234567" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>ETA (optional)</Label>
            <Input type="date" value={eta} onChange={(e) => setEta(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={createShipment.isPending}>{createShipment.isPending ? 'Saving…' : 'Create Shipment'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
