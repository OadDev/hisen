import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCreateVendor } from '@/features/vendors/api'
import { ApiError } from '@/lib/api-client'

const schema = z.object({
  name: z.string().min(2, 'Vendor name is required'),
  category: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  status: z.string().min(1, 'Select a status'),
})

type FormValues = z.infer<typeof schema>

export function VendorFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { status: 'active' } })

  const createVendor = useCreateVendor()

  async function onSubmit(values: FormValues) {
    try {
      const vendor = await createVendor.mutateAsync({
        name: values.name,
        category: values.category || undefined,
        city: values.city || undefined,
        country: values.country || undefined,
        status: values.status as 'active' | 'inactive' | 'blacklisted',
      })
      toast.success(`Vendor ${vendor.name} created`)
      reset()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create vendor')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New Vendor</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
          <div className="col-span-2 flex flex-col gap-1.5">
            <Label>Vendor name</Label>
            <Input {...register('name')} placeholder="Precision Bearings Co." />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Category</Label>
            <Input {...register('category')} placeholder="Bearings & Mechanical" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Status</Label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="blacklisted">Blacklisted</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>City</Label>
            <Input {...register('city')} placeholder="Pune" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Country</Label>
            <Input {...register('country')} placeholder="India" />
          </div>
          <DialogFooter className="col-span-2 mt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>Create Vendor</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
