import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateBomComponent } from '@/features/bom/api'
import { ApiError } from '@/lib/api-client'

/** Adds either a top-level assembly (parentId omitted) or a leaf component under one (parentId given). */
export function BomComponentDialog({
  open,
  onOpenChange,
  machineProductId,
  parentId,
  parentName,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  machineProductId: number
  parentId?: number
  parentName?: string
}) {
  const isAssembly = parentId === undefined
  const [partNo, setPartNo] = useState('')
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState(isAssembly ? 'set' : 'pcs')
  const [unitCost, setUnitCost] = useState('')
  const [supplier, setSupplier] = useState('')

  const createComponent = useCreateBomComponent(machineProductId)

  function reset() {
    setPartNo('')
    setName('')
    setQuantity('1')
    setUnit(isAssembly ? 'set' : 'pcs')
    setUnitCost('')
    setSupplier('')
  }

  async function handleSave() {
    if (!partNo.trim() || !name.trim()) {
      toast.error('Part number and name are required')
      return
    }
    try {
      await createComponent.mutateAsync({
        machine_product_id: machineProductId,
        parent_id: parentId,
        part_no: partNo,
        name,
        quantity: quantity ? Number(quantity) : undefined,
        unit: unit || undefined,
        unit_cost: unitCost ? Number(unitCost) : undefined,
        supplier: supplier || undefined,
      })
      toast.success(isAssembly ? 'Assembly added' : 'Component added')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to save')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isAssembly ? 'Add Assembly' : `Add Component to ${parentName ?? 'Assembly'}`}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label>Part No.</Label>
          <Input value={partNo} onChange={(e) => setPartNo(e.target.value)} placeholder={isAssembly ? 'ASM-1001' : 'PN-10001'} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={isAssembly ? 'Structural Frame Assembly' : 'Ball Screw Assembly'} />
        </div>

        {!isAssembly && (
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Quantity</Label>
              <Input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Unit</Label>
              <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="pcs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Unit Cost (₹)</Label>
              <Input type="number" min={0} value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="2500" />
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label>Supplier</Label>
          <Input value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="In-house Fabrication" />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={createComponent.isPending}>{createComponent.isPending ? 'Saving…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
