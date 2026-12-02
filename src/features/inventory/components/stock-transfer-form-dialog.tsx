import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCreateStockTransfer, useWarehouses } from '@/features/inventory/api'
import { ApiError } from '@/lib/api-client'

function todayInput() {
  return new Date().toISOString().slice(0, 10)
}

export function StockTransferFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [item, setItem] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [fromWarehouseId, setFromWarehouseId] = useState('')
  const [toWarehouseId, setToWarehouseId] = useState('')
  const [requestedDate, setRequestedDate] = useState(todayInput())

  const { data: warehousesPage } = useWarehouses({ per_page: 100 })
  const warehouses = warehousesPage?.data ?? []
  const createTransfer = useCreateStockTransfer()

  function reset() {
    setItem('')
    setQuantity('1')
    setFromWarehouseId('')
    setToWarehouseId('')
    setRequestedDate(todayInput())
  }

  async function handleSave() {
    if (!item.trim() || !fromWarehouseId || !toWarehouseId) {
      toast.error('Item, source, and destination warehouse are required')
      return
    }
    if (fromWarehouseId === toWarehouseId) {
      toast.error('Source and destination warehouse must be different')
      return
    }
    const from = warehouses.find((w) => w.id === fromWarehouseId)
    const to = warehouses.find((w) => w.id === toWarehouseId)
    if (!from || !to) {
      toast.error('Select valid warehouses')
      return
    }
    try {
      await createTransfer.mutateAsync({
        item,
        quantity: Number(quantity),
        from_warehouse_id: from.dbId,
        to_warehouse_id: to.dbId,
        requested_date: requestedDate,
      })
      toast.success('Transfer requested')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create transfer')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Stock Transfer</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label>Item</Label>
          <Input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Servo Drive Board" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>From Warehouse</Label>
            <Select value={fromWarehouseId} onValueChange={setFromWarehouseId}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Source" /></SelectTrigger>
              <SelectContent>
                {warehouses.map((w) => (
                  <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>To Warehouse</Label>
            <Select value={toWarehouseId} onValueChange={setToWarehouseId}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Destination" /></SelectTrigger>
              <SelectContent>
                {warehouses.map((w) => (
                  <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Quantity</Label>
            <Input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Requested Date</Label>
            <Input type="date" value={requestedDate} onChange={(e) => setRequestedDate(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={createTransfer.isPending}>{createTransfer.isPending ? 'Saving…' : 'Request Transfer'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
