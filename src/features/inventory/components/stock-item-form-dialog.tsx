import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCreateStockItem, useWarehouses } from '@/features/inventory/api'
import { ApiError } from '@/lib/api-client'

export function StockItemFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [sku, setSku] = useState('')
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [warehouseId, setWarehouseId] = useState<string>('')
  const [binLocation, setBinLocation] = useState('')
  const [quantity, setQuantity] = useState('0')
  const [reorderLevel, setReorderLevel] = useState('0')
  const [unit, setUnit] = useState('pcs')
  const [batchNumber, setBatchNumber] = useState('')

  const { data: warehousesPage } = useWarehouses({ per_page: 100 })
  const warehouses = warehousesPage?.data ?? []
  const createStockItem = useCreateStockItem()

  function reset() {
    setSku('')
    setName('')
    setCategory('')
    setWarehouseId('')
    setBinLocation('')
    setQuantity('0')
    setReorderLevel('0')
    setUnit('pcs')
    setBatchNumber('')
  }

  async function handleSave() {
    if (!sku.trim() || !name.trim() || !warehouseId) {
      toast.error('SKU, name, and warehouse are required')
      return
    }
    const warehouse = warehouses.find((w) => w.id === warehouseId)
    if (!warehouse) {
      toast.error('Select a valid warehouse')
      return
    }
    try {
      await createStockItem.mutateAsync({
        sku,
        name,
        category: category || undefined,
        warehouse_id: warehouse.dbId,
        bin_location: binLocation || undefined,
        quantity: Number(quantity),
        reorder_level: Number(reorderLevel),
        unit: unit || undefined,
        batch_number: batchNumber || undefined,
      })
      toast.success('Stock item added')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add stock item')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New Stock Entry</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>SKU</Label>
            <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="HM-SP-1004" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Category</Label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Spare Parts" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Item Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Servo Drive Board" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Warehouse</Label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select warehouse" /></SelectTrigger>
              <SelectContent>
                {warehouses.map((w) => (
                  <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Bin Location</Label>
            <Input value={binLocation} onChange={(e) => setBinLocation(e.target.value)} placeholder="A-12-3" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Quantity</Label>
            <Input type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Reorder Level</Label>
            <Input type="number" min={0} value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Unit</Label>
            <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="pcs" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Batch Number (optional)</Label>
          <Input value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} placeholder="B-2026-114" />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={createStockItem.isPending}>{createStockItem.isPending ? 'Saving…' : 'Add Stock Item'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
