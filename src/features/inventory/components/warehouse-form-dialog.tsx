import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCreateWarehouse, type WarehouseType } from '@/features/inventory/api'
import { ApiError } from '@/lib/api-client'

export function WarehouseFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [type, setType] = useState<WarehouseType>('regional')
  const [binLocations, setBinLocations] = useState('0')

  const createWarehouse = useCreateWarehouse()

  function reset() {
    setName('')
    setCity('')
    setType('regional')
    setBinLocations('0')
  }

  async function handleSave() {
    if (!name.trim()) {
      toast.error('Warehouse name is required')
      return
    }
    try {
      await createWarehouse.mutateAsync({
        name,
        city: city || undefined,
        type,
        bin_locations: binLocations ? Number(binLocations) : undefined,
      })
      toast.success('Warehouse added')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add warehouse')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Warehouse</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label>Warehouse Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Chennai Regional Warehouse" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>City</Label>
            <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Chennai" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as WarehouseType)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="main">Main</SelectItem>
                <SelectItem value="regional">Regional</SelectItem>
                <SelectItem value="bonded">Bonded</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Bin Locations</Label>
          <Input type="number" min={0} value={binLocations} onChange={(e) => setBinLocations(e.target.value)} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={createWarehouse.isPending}>{createWarehouse.isPending ? 'Saving…' : 'Add Warehouse'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
