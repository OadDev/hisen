import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCustomers } from '@/features/customers/api'
import { useStaffDirectory } from '@/features/crm/api'
import { useCreateAmcContract } from '@/features/amc/api'
import { ApiError } from '@/lib/api-client'

function todayInput() {
  return new Date().toISOString().slice(0, 10)
}

function oneYearFrom(dateStr: string) {
  const d = new Date(dateStr)
  d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().slice(0, 10)
}

export function AmcFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [customerId, setCustomerId] = useState('')
  const [machine, setMachine] = useState('')
  const [serialNumber, setSerialNumber] = useState('')
  const [startDate, setStartDate] = useState(todayInput())
  const [endDate, setEndDate] = useState(() => oneYearFrom(todayInput()))
  const [visitsPerYear, setVisitsPerYear] = useState('4')
  const [value, setValue] = useState('')
  const [engineerId, setEngineerId] = useState('')

  const { data: customersPage } = useCustomers({ per_page: 100 })
  const customers = customersPage?.data ?? []
  const { data: engineers } = useStaffDirectory({ role: 'field_service_engineer' })
  const createAmc = useCreateAmcContract()

  function reset() {
    setCustomerId('')
    setMachine('')
    setSerialNumber('')
    setStartDate(todayInput())
    setEndDate(oneYearFrom(todayInput()))
    setVisitsPerYear('4')
    setValue('')
    setEngineerId('')
  }

  async function handleSave() {
    if (!customerId || !machine.trim() || !serialNumber.trim()) {
      toast.error('Customer, machine, and serial number are required')
      return
    }
    try {
      await createAmc.mutateAsync({
        customer_id: customerId,
        machine,
        serial_number: serialNumber,
        start_date: startDate,
        end_date: endDate,
        visits_per_year: visitsPerYear ? Number(visitsPerYear) : undefined,
        value: value ? Number(value) : undefined,
        assigned_engineer_id: engineerId ? Number(engineerId) : undefined,
      })
      toast.success('AMC contract created')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create AMC contract')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New AMC Contract</DialogTitle>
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

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Machine</Label>
            <Input value={machine} onChange={(e) => setMachine(e.target.value)} placeholder="HM CNC Router Pro 1325" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Serial Number</Label>
            <Input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="HSN-14284935" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Start Date</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>End Date</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Visits / Year</Label>
            <Input type="number" min={1} value={visitsPerYear} onChange={(e) => setVisitsPerYear(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Contract Value (₹)</Label>
            <Input type="number" min={0} value={value} onChange={(e) => setValue(e.target.value)} placeholder="150000" />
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

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={createAmc.isPending}>{createAmc.isPending ? 'Saving…' : 'Create Contract'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
