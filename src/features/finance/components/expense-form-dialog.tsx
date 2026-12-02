import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useCreateExpense } from '@/features/finance/api'
import { ApiError } from '@/lib/api-client'

export function ExpenseFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10))

  const createExpense = useCreateExpense()

  function reset() {
    setCategory('')
    setDescription('')
    setAmount('')
    setExpenseDate(new Date().toISOString().slice(0, 10))
  }

  async function handleSave() {
    if (!category.trim() || !amount) {
      toast.error('Category and amount are required')
      return
    }
    try {
      await createExpense.mutateAsync({
        category,
        description: description || undefined,
        amount: Number(amount),
        expense_date: expenseDate,
      })
      toast.success('Expense submitted')
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to submit expense')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Expense</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Category</Label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Travel" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Amount (₹)</Label>
            <Input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="5000" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Description (optional)</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Site visit travel and accommodation" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Expense Date</Label>
          <Input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={createExpense.isPending}>{createExpense.isPending ? 'Saving…' : 'Submit Expense'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
