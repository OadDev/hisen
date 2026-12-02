import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useVendors } from '@/features/vendors/api'
import { useCreatePayable } from '@/features/finance/api'
import { ApiError } from '@/lib/api-client'

export function PayableFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [vendorId, setVendorId] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10))

  const { data: vendorsPage } = useVendors({ per_page: 100 })
  const vendors = vendorsPage?.data ?? []
  const createPayable = useCreatePayable()

  function reset() {
    setVendorId('')
    setAmount('')
    setDueDate(new Date().toISOString().slice(0, 10))
  }

  async function handleSave() {
    const vendor = vendors.find((v) => v.id === vendorId)
    if (!vendor || !amount) {
      toast.error('Vendor and amount are required')
      return
    }
    try {
      await createPayable.mutateAsync({
        vendor_id: vendor.dbId,
        vendor_name: vendor.name,
        amount: Number(amount),
        due_date: dueDate,
      })
      toast.success('Payable recorded')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to record payable')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment Obligation</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label>Vendor</Label>
          <Select value={vendorId} onValueChange={setVendorId}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select vendor" /></SelectTrigger>
            <SelectContent>
              {vendors.map((v) => (
                <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Amount (₹)</Label>
            <Input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="150000" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Due Date</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={createPayable.isPending}>{createPayable.isPending ? 'Saving…' : 'Record Payable'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
