import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { useProducts } from '@/features/catalog/api'
import { useBomTree, useDeleteBomComponent, useUpdateBomComponent, type BomComponent } from '@/features/bom/api'
import { BomComponentDialog } from '@/features/bom/components/bom-component-dialog'
import { formatCurrency } from '@/lib/utils'
import { Layers, Boxes, Wallet, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError } from '@/lib/api-client'

function componentCost(c: BomComponent): number {
  if (c.children && c.children.length > 0) return c.children.reduce((sum, child) => sum + componentCost(child) * child.quantity, 0)
  return c.unitCost
}

export function BomPage() {
  const [machineId, setMachineId] = useState<number | undefined>()
  const [addAssemblyOpen, setAddAssemblyOpen] = useState(false)
  const [addComponentFor, setAddComponentFor] = useState<BomComponent | undefined>()

  const { data: machinesPage, isLoading: machinesLoading } = useProducts({ category: 'Machines', per_page: 100 })
  const machines = useMemo(() => (machinesPage?.data ?? []).filter((p) => p.status === 'active'), [machinesPage])
  const selectedMachineId = machineId ?? machines[0]?.id

  const { data: bomTree, isLoading: bomLoading } = useBomTree(selectedMachineId)
  const updateComponent = useUpdateBomComponent(selectedMachineId)
  const deleteComponent = useDeleteBomComponent(selectedMachineId)

  const machine = machines.find((m) => m.id === selectedMachineId)
  const tree = useMemo(() => bomTree ?? [], [bomTree])

  const totalCost = useMemo(() => tree.reduce((sum, c) => sum + componentCost(c) * c.quantity, 0), [tree])
  const totalParts = useMemo(() => tree.reduce((sum, c) => sum + (c.children?.length ?? 0), 0), [tree])

  async function handleFieldCommit(id: number, field: 'quantity' | 'unit_cost', value: number) {
    if (Number.isNaN(value)) return
    try {
      await updateComponent.mutateAsync({ id, [field]: value })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update component')
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteComponent.mutateAsync(id)
      toast.success('Removed')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete')
    }
  }

  if (machinesLoading) {
    return <PageSkeleton />
  }

  return (
    <div>
      <PageHeader
        title="Bill of Materials"
        description="Multi-level BOM with supplier mapping and cost roll-up."
        actions={
          <Button size="sm" onClick={() => setAddAssemblyOpen(true)} disabled={!selectedMachineId}>
            <Plus /> Add Assembly
          </Button>
        }
      />

      <div className="mb-4 flex items-center gap-3">
        <span className="text-sm font-medium text-muted-foreground">Machine:</span>
        <Select value={selectedMachineId ? String(selectedMachineId) : undefined} onValueChange={(v) => setMachineId(Number(v))}>
          <SelectTrigger className="w-72"><SelectValue /></SelectTrigger>
          <SelectContent>
            {machines.map((m) => (
              <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-4">
        <KpiCard label="Total BOM Cost" value={formatCurrency(totalCost)} icon={Wallet} accent="chart-1" />
        <KpiCard label="Component Count" value={String(totalParts)} icon={Boxes} accent="chart-2" />
        <KpiCard label="Assemblies" value={String(tree.length)} icon={Layers} accent="chart-3" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{machine?.name}</CardTitle>
        </CardHeader>
        <CardContent>
          {bomLoading ? (
            <p className="text-sm text-muted-foreground">Loading BOM…</p>
          ) : tree.length === 0 ? (
            <EmptyState icon={Layers} title="No BOM defined yet" description="Add the first assembly to start building this machine's bill of materials." />
          ) : (
            <Accordion type="multiple" defaultValue={[String(tree[0]?.id)]}>
              {tree.map((assembly) => (
                <AccordionItem key={assembly.id} value={String(assembly.id)}>
                  <AccordionTrigger>
                    <div className="flex flex-1 items-center justify-between pr-4">
                      <span>{assembly.name}</span>
                      <span className="flex items-center gap-1 text-sm font-normal text-muted-foreground">
                        {formatCurrency(componentCost(assembly))}
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-destructive"
                        >
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => { e.stopPropagation(); handleDelete(assembly.id) }}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); handleDelete(assembly.id) } }}
                          >
                            <Trash2 />
                          </span>
                        </Button>
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-col divide-y">
                      {(assembly.children ?? []).map((c) => (
                        <div key={c.id} className="grid grid-cols-6 items-center gap-2 py-2 text-sm">
                          <span className="col-span-2 font-medium">{c.name}</span>
                          <span className="text-muted-foreground">{c.partNo}</span>
                          <span className="text-muted-foreground">{c.supplier ?? '—'}</span>
                          <Input
                            type="number"
                            min={1}
                            defaultValue={c.quantity}
                            className="h-8 w-16"
                            onBlur={(e) => handleFieldCommit(c.id, 'quantity', e.target.valueAsNumber)}
                          />
                          <div className="flex items-center justify-end gap-1">
                            <Input
                              type="number"
                              min={0}
                              defaultValue={c.unitCost}
                              className="h-8 w-24 text-right"
                              onBlur={(e) => handleFieldCommit(c.id, 'unit_cost', e.target.valueAsNumber)}
                            />
                            <Button variant="ghost" size="icon" className="size-7 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(c.id)}>
                              <Trash2 />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => setAddComponentFor(assembly)}>
                      <Plus /> Add Component
                    </Button>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>

      {selectedMachineId && (
        <BomComponentDialog
          open={addAssemblyOpen}
          onOpenChange={setAddAssemblyOpen}
          machineProductId={selectedMachineId}
        />
      )}
      {selectedMachineId && addComponentFor && (
        <BomComponentDialog
          open={!!addComponentFor}
          onOpenChange={(open) => !open && setAddComponentFor(undefined)}
          machineProductId={selectedMachineId}
          parentId={addComponentFor.id}
          parentName={addComponentFor.name}
        />
      )}
    </div>
  )
}
