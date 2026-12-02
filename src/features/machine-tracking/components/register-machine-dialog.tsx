import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCustomers } from '@/features/customers/api'
import { useRegisterMachine } from '@/features/machine-tracking/api'
import { ApiError } from '@/lib/api-client'

function oneYearFromToday() {
  const d = new Date()
  d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().slice(0, 10)
}

export function RegisterMachineDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [customerId, setCustomerId] = useState('')
  const [productName, setProductName] = useState('')
  const [serialNumber, setSerialNumber] = useState('')
  const [installedOn, setInstalledOn] = useState(() => new Date().toISOString().slice(0, 10))
  const [warrantyEndsOn, setWarrantyEndsOn] = useState(oneYearFromToday)

  const { data: customersPage } = useCustomers({ per_page: 100 })
  const customers = customersPage?.data ?? []
  const registerMachine = useRegisterMachine()

  function reset() {
    setCustomerId('')
    setProductName('')
    setSerialNumber('')
    setInstalledOn(new Date().toISOString().slice(0, 10))
    setWarrantyEndsOn(oneYearFromToday())
  }

  async function handleSave() {
    if (!customerId || !productName.trim() || !serialNumber.trim()) {
      toast.error('Customer, machine name, and serial number are required')
      return
    }
    if (!warrantyEndsOn) {
      toast.error('Warranty end date is required')
      return
    }
    try {
      await registerMachine.mutateAsync({
        customer_id: customerId,
        product_name: productName,
        serial_number: serialNumber,
        installed_on: installedOn,
        warranty_ends_on: warrantyEndsOn,
      })
      toast.success('Machine registered')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to register machine')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Register Machine</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label>Customer</Label>
          <Select value={customerId} onValueChange={setCustomerId}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select customer" /></SelectTrigger>
            <SelectContent>
              {customers.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Machine Name</Label>
          <Input value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="HM CNC Router Pro 1325" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Serial Number</Label>
          <Input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="HSN-14284935" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Installed On</Label>
            <Input type="date" value={installedOn} onChange={(e) => setInstalledOn(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Warranty Ends</Label>
            <Input type="date" value={warrantyEndsOn} onChange={(e) => setWarrantyEndsOn(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={registerMachine.isPending}>{registerMachine.isPending ? 'Saving…' : 'Register Machine'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
