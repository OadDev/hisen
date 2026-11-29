import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/page-header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { Stepper } from '@/features/configurator/components/stepper'
import { ProductThumbnail } from '@/components/shared/product-thumbnail'
import { VOLTAGE_OPTIONS, COUNTRY_STANDARDS } from '@/mock/products'
import { useProducts } from '@/features/catalog/api'
import { useCustomers } from '@/features/customers/api'
import { useCreateQuotation } from '@/features/quotations/api'
import { formatCurrency } from '@/lib/utils'
import { ApiError } from '@/lib/api-client'

const MODULES = [
  { id: 'rotary-axis', label: '4th Axis Rotary Attachment', price: 185000 },
  { id: 'auto-tool-changer', label: 'Automatic Tool Changer (ATC)', price: 320000 },
  { id: 'advanced-plc', label: 'Advanced PLC Control Package', price: 95000 },
  { id: 'remote-monitoring', label: 'IoT Remote Monitoring Module', price: 65000 },
  { id: 'high-speed-spindle', label: 'High-Speed Spindle Upgrade', price: 145000 },
]

const STEPS = [
  { id: 'machine', label: 'Select Machine' },
  { id: 'modules', label: 'Modules & Options' },
  { id: 'power', label: 'Voltage & Standard' },
  { id: 'accessories', label: 'Accessories' },
  { id: 'warranty', label: 'Warranty & Installation' },
  { id: 'review', label: 'Review & Quotation' },
]

export function ConfiguratorPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [step, setStep] = useState(0)
  const [machineId, setMachineId] = useState<number | undefined>(() => {
    const v = searchParams.get('machineId')
    return v ? Number(v) : undefined
  })
  const [modules, setModules] = useState<string[]>([])
  const [voltage, setVoltage] = useState(VOLTAGE_OPTIONS[1])
  const [countryStandard, setCountryStandard] = useState(COUNTRY_STANDARDS[0])
  const [accessoryIds, setAccessoryIds] = useState<number[]>([])
  const [warranty, setWarranty] = useState('1')
  const [installation, setInstallation] = useState('onsite')
  const [customerId, setCustomerId] = useState<string | undefined>(() => searchParams.get('customerId') ?? undefined)

  const { data: machinesPage, isLoading: machinesLoading } = useProducts({ category: 'Machines', per_page: 100 })
  const { data: accessoriesPage, isLoading: accessoriesLoading } = useProducts({ category: 'Accessories', per_page: 100 })
  const { data: customersPage, isLoading: customersLoading } = useCustomers({ per_page: 100 })
  const createQuotation = useCreateQuotation()

  const machines = useMemo(() => (machinesPage?.data ?? []).filter((p) => p.status === 'active'), [machinesPage])
  const accessoryOptions = useMemo(() => (accessoriesPage?.data ?? []).filter((p) => p.status === 'active'), [accessoriesPage])
  const customers = customersPage?.data ?? []

  const machine = machines.find((m) => m.id === machineId) ?? machines[0]

  const pricing = useMemo(() => {
    const base = Number(machine?.price ?? 0)
    const modulesTotal = modules.reduce((sum, id) => sum + (MODULES.find((m) => m.id === id)?.price ?? 0), 0)
    const accessoriesTotal = accessoryIds.reduce((sum, id) => sum + Number(accessoryOptions.find((a) => a.id === id)?.price ?? 0), 0)
    const warrantyExtra = warranty === '1' ? 0 : warranty === '2' ? base * 0.03 : base * 0.055
    const installationFee = installation === 'onsite' ? 85000 : 0
    const subtotal = base + modulesTotal + accessoriesTotal + warrantyExtra + installationFee
    const gst = subtotal * 0.18
    return { base, modulesTotal, accessoriesTotal, warrantyExtra, installationFee, subtotal, gst, total: subtotal + gst }
  }, [machine, modules, accessoryIds, accessoryOptions, warranty, installation])

  function toggle<T>(list: T[], setList: (v: T[]) => void, id: T) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  }

  async function handleGenerateQuotation() {
    if (!machine) {
      toast.error('Select a machine first')
      return
    }
    const customer = customers.find((c) => c.id === customerId)
    if (!customer) {
      toast.error('Link a customer before generating a quotation')
      setStep(4)
      return
    }

    const lineItems = [
      { product_name: `${machine.name} (${voltage}, ${countryStandard})`, quantity: 1, unit_price: Number(machine.price) },
      ...modules.map((id) => {
        const m = MODULES.find((mod) => mod.id === id)!
        return { product_name: m.label, quantity: 1, unit_price: m.price }
      }),
      ...accessoryIds.map((id) => {
        const a = accessoryOptions.find((acc) => acc.id === id)!
        return { product_name: a.name, quantity: 1, unit_price: Number(a.price) }
      }),
      ...(pricing.warrantyExtra > 0 ? [{ product_name: `Extended Warranty (${warranty} Years)`, quantity: 1, unit_price: pricing.warrantyExtra }] : []),
      ...(pricing.installationFee > 0 ? [{ product_name: 'Onsite Installation', quantity: 1, unit_price: pricing.installationFee }] : []),
    ]

    try {
      const quotation = await createQuotation.mutateAsync({ customer_id: customer.id, line_items: lineItems })
      toast.success('Quotation created')
      navigate(`/quotations/${quotation.id}`)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create quotation')
    }
  }

  if (machinesLoading || accessoriesLoading || customersLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader title="Machine Configurator" description="Build a configured machine and generate a quotation instantly." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr_340px]">
        <div className="hidden lg:block">
          <Stepper steps={STEPS} current={step} onStepClick={setStep} />
        </div>

        <Card className="min-h-[480px]">
          <CardContent className="pt-6">
            {step === 0 && (
              <div>
                <h3 className="mb-4 text-sm font-semibold">Choose a machine</h3>
                <div className="flex max-h-[420px] flex-col gap-3 overflow-y-auto pr-1">
                  {machines.length === 0 && <p className="text-sm text-muted-foreground">No active machines in the catalog yet.</p>}
                  {machines.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMachineId(m.id)}
                      className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${(machineId ?? machines[0]?.id) === m.id ? 'border-primary ring-1 ring-primary' : 'hover:bg-accent/50'}`}
                    >
                      <ProductThumbnail seed={m.sku} category={m.category} className="size-14 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{m.name}</p>
                        <p className="text-xs text-muted-foreground">{formatCurrency(Number(m.price))}</p>
                      </div>
                      {(machineId ?? machines[0]?.id) === m.id && <Check className="ml-auto size-4 shrink-0 text-primary" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h3 className="mb-4 text-sm font-semibold">Select optional modules</h3>
                <div className="flex flex-col gap-3">
                  {MODULES.map((m) => (
                    <label key={m.id} className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent/40">
                      <div className="flex items-center gap-3">
                        <Checkbox checked={modules.includes(m.id)} onCheckedChange={() => toggle(modules, setModules, m.id)} />
                        <span className="text-sm font-medium">{m.label}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">+{formatCurrency(m.price)}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-6">
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Voltage</h3>
                  <RadioGroup value={voltage} onValueChange={setVoltage} className="grid grid-cols-2 gap-3">
                    {VOLTAGE_OPTIONS.map((v) => (
                      <label key={v} className="flex items-center gap-2 rounded-lg border p-3 hover:bg-accent/40">
                        <RadioGroupItem value={v} />
                        <span className="text-sm">{v}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Country / Regional Standard</h3>
                  <RadioGroup value={countryStandard} onValueChange={setCountryStandard} className="grid grid-cols-2 gap-3">
                    {COUNTRY_STANDARDS.map((c) => (
                      <label key={c} className="flex items-center gap-2 rounded-lg border p-3 hover:bg-accent/40">
                        <RadioGroupItem value={c} />
                        <span className="text-sm">{c}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h3 className="mb-4 text-sm font-semibold">Add accessories</h3>
                <div className="flex max-h-[420px] flex-col gap-3 overflow-y-auto pr-1">
                  {accessoryOptions.length === 0 && <p className="text-sm text-muted-foreground">No active accessories in the catalog yet.</p>}
                  {accessoryOptions.map((a) => (
                    <label key={a.id} className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent/40">
                      <div className="flex items-center gap-3">
                        <Checkbox checked={accessoryIds.includes(a.id)} onCheckedChange={() => toggle(accessoryIds, setAccessoryIds, a.id)} />
                        <span className="text-sm font-medium">{a.name}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">+{formatCurrency(Number(a.price))}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="flex flex-col gap-6">
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Warranty period</h3>
                  <RadioGroup value={warranty} onValueChange={setWarranty} className="grid grid-cols-3 gap-3">
                    {[['1', '1 Year (Standard)'], ['2', '2 Years (+3%)'], ['3', '3 Years (+5.5%)']].map(([v, label]) => (
                      <label key={v} className="flex items-center gap-2 rounded-lg border p-3 hover:bg-accent/40">
                        <RadioGroupItem value={v} />
                        <span className="text-sm">{label}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Installation</h3>
                  <RadioGroup value={installation} onValueChange={setInstallation} className="grid grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 rounded-lg border p-3 hover:bg-accent/40">
                      <RadioGroupItem value="onsite" />
                      <span className="text-sm">Onsite installation (+₹85,000)</span>
                    </label>
                    <label className="flex items-center gap-2 rounded-lg border p-3 hover:bg-accent/40">
                      <RadioGroupItem value="remote" />
                      <span className="text-sm">Remote / self-installation</span>
                    </label>
                  </RadioGroup>
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Link to customer</h3>
                  <p className="mb-2 text-xs text-muted-foreground">Required to generate a quotation from this configuration.</p>
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger className="w-full sm:w-96">
                      <SelectValue placeholder="Select existing customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {step === 5 && (
              <div>
                <h3 className="mb-4 text-sm font-semibold">Quotation Preview</h3>
                <div className="rounded-lg border p-5">
                  <div className="flex items-start justify-between border-b pb-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Prepared for</p>
                      <p className="font-medium">{customers.find((c) => c.id === customerId)?.name ?? 'No customer linked yet'}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <ProductThumbnail seed={machine?.sku ?? ''} category="Machines" className="size-16 shrink-0" />
                    <div>
                      <p className="font-medium">{machine?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {voltage} · {countryStandard} · {warranty} Year Warranty · {installation === 'onsite' ? 'Onsite Installation' : 'Remote Installation'}
                      </p>
                    </div>
                  </div>
                  {(modules.length > 0 || accessoryIds.length > 0) && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {modules.map((id) => (
                        <Badge key={id} variant="outline">{MODULES.find((m) => m.id === id)?.label}</Badge>
                      ))}
                      {accessoryIds.map((id) => (
                        <Badge key={id} variant="outline">{accessoryOptions.find((a) => a.id === id)?.name}</Badge>
                      ))}
                    </div>
                  )}
                  <Separator className="my-4" />
                  <PriceRows pricing={pricing} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={handleGenerateQuotation} disabled={createQuotation.isPending}>
                    <FileText /> {createQuotation.isPending ? 'Creating…' : 'Generate Quotation'}
                  </Button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">You can email the PDF or share it on WhatsApp from the quotation page once it's created.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Live Price Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <PriceRows pricing={pricing} compact />
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
              <ChevronLeft /> Back
            </Button>
            <Button className="flex-1" onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))} disabled={step === STEPS.length - 1}>
              Next <ChevronRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function PriceRows({ pricing, compact }: { pricing: { base: number; modulesTotal: number; accessoriesTotal: number; warrantyExtra: number; installationFee: number; subtotal: number; gst: number; total: number }; compact?: boolean }) {
  return (
    <div className={compact ? 'flex flex-col gap-2 text-sm' : 'flex flex-col gap-2 text-sm max-w-sm ml-auto'}>
      <Row label="Base machine price" value={pricing.base} />
      {pricing.modulesTotal > 0 && <Row label="Modules & options" value={pricing.modulesTotal} />}
      {pricing.accessoriesTotal > 0 && <Row label="Accessories" value={pricing.accessoriesTotal} />}
      {pricing.warrantyExtra > 0 && <Row label="Extended warranty" value={pricing.warrantyExtra} />}
      {pricing.installationFee > 0 && <Row label="Installation" value={pricing.installationFee} />}
      <Separator className="my-1" />
      <Row label="Subtotal" value={pricing.subtotal} />
      <Row label="GST (18%)" value={pricing.gst} />
      <Separator className="my-1" />
      <div className="flex items-center justify-between text-base font-semibold">
        <span>Total</span>
        <span>{formatCurrency(pricing.total)}</span>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-muted-foreground">
      <span>{label}</span>
      <span className="font-medium text-foreground">{formatCurrency(value)}</span>
    </div>
  )
}
