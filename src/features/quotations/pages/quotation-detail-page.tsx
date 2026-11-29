import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Mail, MessageCircle, Printer, ShoppingCart, History, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { EmptyState } from '@/components/shared/empty-state'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import {
  useQuotation,
  useConvertQuotationToSalesOrder,
  useUpdateQuotation,
  useEmailQuotation,
  useApproveDiscount,
  useRejectDiscount,
  openQuotationPdf,
  DISCOUNT_APPROVAL_THRESHOLD,
  type QuotationPriority,
} from '@/features/quotations/api'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import { toast } from 'sonner'
import { ApiError } from '@/lib/api-client'
import { useAuthStore } from '@/stores/auth-store'

export function QuotationDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: quotation, isLoading, isError, error } = useQuotation(id)
  const convert = useConvertQuotationToSalesOrder()
  const updateQuotation = useUpdateQuotation()
  const emailQuotation = useEmailQuotation()
  const approveDiscount = useApproveDiscount()
  const rejectDiscount = useRejectDiscount()
  const role = useAuthStore((s) => s.user?.role)
  const canApproveDiscount = role === 'sales_manager' || role === 'super_admin'
  const [pdfLoading, setPdfLoading] = useState(false)

  if (isLoading) {
    return <PageSkeleton />
  }

  if (isError || !quotation) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Quotation not found"
        description={error?.message ?? 'This quotation may have been removed.'}
      />
    )
  }

  const customer = quotation.customer
  const owner = quotation.owner

  const subtotal = quotation.lineItems.reduce((sum, li) => sum + li.quantity * li.unitPrice * (1 - li.discountPct / 100), 0)
  const afterDiscount = subtotal * (1 - quotation.discountPct / 100)
  const tax = afterDiscount * (quotation.taxPct / 100)

  async function handleConvert() {
    if (!id) return
    try {
      await convert.mutateAsync(id)
      toast.success('Sales order created')
      navigate('/sales-orders')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to convert quotation')
    }
  }

  async function handlePriorityChange(priority: QuotationPriority) {
    if (!id) return
    try {
      await updateQuotation.mutateAsync({ id, priority })
      toast.success('Priority updated')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update priority')
    }
  }

  async function handleWatermarkToggle(watermark: boolean) {
    if (!id) return
    try {
      await updateQuotation.mutateAsync({ id, watermark })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update watermark setting')
    }
  }

  async function handleDiscountChange(discount_pct: number) {
    if (!id || !quotation || Number.isNaN(discount_pct) || discount_pct === quotation.discountPct) return
    try {
      await updateQuotation.mutateAsync({ id, discount_pct })
      toast.success(
        discount_pct > DISCOUNT_APPROVAL_THRESHOLD
          ? 'Discount updated — this now needs sales manager approval before the quotation can be converted.'
          : 'Discount updated',
      )
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update discount')
    }
  }

  async function handleApproveDiscount() {
    if (!id) return
    try {
      await approveDiscount.mutateAsync(id)
      toast.success('Discount approved')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to approve discount')
    }
  }

  async function handleRejectDiscount() {
    if (!id) return
    try {
      await rejectDiscount.mutateAsync(id)
      toast.success('Discount rejected')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to reject discount')
    }
  }

  async function handlePrint() {
    if (!id) return
    setPdfLoading(true)
    try {
      await openQuotationPdf(id)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to generate PDF')
    } finally {
      setPdfLoading(false)
    }
  }

  async function handleEmail() {
    if (!id) return
    try {
      const result = await emailQuotation.mutateAsync({ id })
      toast.success(result.message)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to send email')
    }
  }

  return (
    <div>
      <Button variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground" onClick={() => navigate('/quotations')}>
        <ArrowLeft /> Back to Quotations
      </Button>
      <PageHeader
        title={quotation.id}
        description={`${customer?.name ?? 'Unknown customer'} · Prepared by ${owner?.name ?? 'Sales Team'}`}
        actions={
          <>
            <StatusBadge status={quotation.priority} className="text-sm px-3 py-1" />
            <StatusBadge status={quotation.status} className="text-sm px-3 py-1" />
            <Button size="sm" variant="outline" onClick={handlePrint} disabled={pdfLoading}><Printer /> {pdfLoading ? 'Preparing…' : 'Print'}</Button>
            <Button size="sm" variant="outline" onClick={handleEmail} disabled={emailQuotation.isPending}>
              <Mail /> {emailQuotation.isPending ? 'Sending…' : 'Email'}
            </Button>
            <Button size="sm" variant="outline"><MessageCircle /> WhatsApp</Button>
            {quotation.status !== 'won' && (
              <Button size="sm" onClick={handleConvert} disabled={convert.isPending}>
                <ShoppingCart /> Convert to Sales Order
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Line Items</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Discount</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quotation.lineItems.map((li) => (
                    <TableRow key={li.id}>
                      <TableCell className="font-medium">{li.productName}</TableCell>
                      <TableCell className="text-right">{li.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(li.unitPrice, quotation.currency)}</TableCell>
                      <TableCell className="text-right">{li.discountPct}%</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(li.quantity * li.unitPrice * (1 - li.discountPct / 100), quotation.currency)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="mt-4 ml-auto flex max-w-xs flex-col gap-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{formatCurrency(subtotal, quotation.currency)}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Discount ({quotation.discountPct}%)</span><span>-{formatCurrency(subtotal - afterDiscount, quotation.currency)}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Tax ({quotation.taxPct}%)</span><span>{formatCurrency(tax, quotation.currency)}</span></div>
                <div className="flex justify-between border-t pt-1.5 text-base font-semibold"><span>Total</span><span>{formatCurrency(quotation.total, quotation.currency)}</span></div>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="versions">
            <TabsList>
              <TabsTrigger value="versions">Version History</TabsTrigger>
              <TabsTrigger value="approval">Approval</TabsTrigger>
            </TabsList>
            <TabsContent value="versions" className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col gap-3">
                    {[...quotation.versions].reverse().map((v) => (
                      <div key={v.version} className="flex items-start gap-3 rounded-lg border p-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <History className="size-4" />
                        </span>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium">Version {v.version}</p>
                            <span className="text-xs text-muted-foreground">{formatDateTime(v.updatedAt)}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{v.note}</p>
                          <p className="mt-1 text-xs text-muted-foreground">by {v.updatedBy?.name ?? 'System'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="approval" className="mt-4">
              <Card>
                <CardContent className="flex flex-col gap-4 pt-6">
                  {quotation.discountApprovalStatus === 'none' && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="size-5 text-success" />
                        <div>
                          <p className="text-sm font-medium">Discount within approved matrix</p>
                          <p className="text-xs text-muted-foreground">Sales Manager approval is not required for discounts of {DISCOUNT_APPROVAL_THRESHOLD}% or less.</p>
                        </div>
                      </div>
                      <Badge variant="success">Auto-approved</Badge>
                    </div>
                  )}

                  {quotation.discountApprovalStatus === 'pending' && (
                    <>
                      <div className="flex items-center justify-between rounded-lg border p-3">
                        <div className="flex items-center gap-3">
                          <AlertTriangle className="size-5 text-warning" />
                          <div>
                            <p className="text-sm font-medium">Discount of {quotation.discountPct}% exceeds the {DISCOUNT_APPROVAL_THRESHOLD}% matrix</p>
                            <p className="text-xs text-muted-foreground">A sales manager must approve this before it can be converted to a sales order.</p>
                          </div>
                        </div>
                        <Badge variant="warning">Pending approval</Badge>
                      </div>
                      {canApproveDiscount ? (
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={handleRejectDiscount} disabled={rejectDiscount.isPending}>
                            <XCircle /> Reject
                          </Button>
                          <Button size="sm" onClick={handleApproveDiscount} disabled={approveDiscount.isPending}>
                            <CheckCircle2 /> Approve
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">Only a sales manager can approve or reject this discount.</p>
                      )}
                    </>
                  )}

                  {quotation.discountApprovalStatus === 'approved' && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="size-5 text-success" />
                        <div>
                          <p className="text-sm font-medium">Discount approved</p>
                          <p className="text-xs text-muted-foreground">
                            By {quotation.discountApprover?.name ?? 'a sales manager'}{quotation.discountApprovedAt ? ` on ${formatDateTime(quotation.discountApprovedAt)}` : ''}
                          </p>
                        </div>
                      </div>
                      <Badge variant="success">Approved</Badge>
                    </div>
                  )}

                  {quotation.discountApprovalStatus === 'rejected' && (
                    <>
                      <div className="flex items-center justify-between rounded-lg border p-3">
                        <div className="flex items-center gap-3">
                          <XCircle className="size-5 text-destructive" />
                          <div>
                            <p className="text-sm font-medium">Discount rejected</p>
                            <p className="text-xs text-muted-foreground">
                              By {quotation.discountApprover?.name ?? 'a sales manager'}{quotation.discountApprovedAt ? ` on ${formatDateTime(quotation.discountApprovedAt)}` : ''}. Lower the discount or ask for reconsideration.
                            </p>
                          </div>
                        </div>
                        <Badge variant="destructive">Rejected</Badge>
                      </div>
                      {canApproveDiscount && (
                        <Button size="sm" onClick={handleApproveDiscount} disabled={approveDiscount.isPending}>
                          <CheckCircle2 /> Approve anyway
                        </Button>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Quotation Details</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Created</span><span className="font-medium">{formatDate(quotation.createdAt)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Valid Until</span><span className="font-medium">{quotation.validUntil ? formatDate(quotation.validUntil) : '—'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Currency</span><span className="font-medium">{quotation.currency}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Owner</span><span className="font-medium">{owner?.name ?? '—'}</span></div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Priority</span>
                <Select value={quotation.priority} onValueChange={(v) => handlePriorityChange(v as QuotationPriority)}>
                  <SelectTrigger size="sm" className="w-28 capitalize">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="watermark-toggle" className="text-muted-foreground font-normal">Watermark on PDF</Label>
                <Switch id="watermark-toggle" checked={quotation.watermark} onCheckedChange={handleWatermarkToggle} />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="discount-pct" className="text-muted-foreground font-normal">Discount %</Label>
                <Input
                  id="discount-pct"
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  defaultValue={quotation.discountPct}
                  className="w-20 text-right"
                  onBlur={(e) => handleDiscountChange(e.target.valueAsNumber)}
                />
              </div>
            </CardContent>
          </Card>
          {customer && (
            <Card>
              <CardHeader><CardTitle className="text-base">Customer</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                <button className="text-left font-medium text-primary hover:underline" onClick={() => navigate(`/customers/${customer.id}`)}>
                  {customer.name}
                </button>
                <p className="text-muted-foreground">{customer.industry}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
