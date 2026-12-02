import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { Landmark, ReceiptText, TrendingUp, Percent } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { useInvoices, useExpenses, usePayables } from '@/features/finance/api'

const GST_RATE = 18

/** Extracts the tax portion from a tax-inclusive amount at the standard 18% rate used across the app's quotations. */
function taxPortion(inclusiveAmount: number) {
  return inclusiveAmount * (GST_RATE / (100 + GST_RATE))
}

export function TaxPage() {
  const { data: invoicesPage, isLoading: invoicesLoading } = useInvoices({ per_page: 500 })
  const { data: expensesPage, isLoading: expensesLoading } = useExpenses({ per_page: 500 })
  const { data: payablesPage, isLoading: payablesLoading } = usePayables({ per_page: 500 })

  if (invoicesLoading || expensesLoading || payablesLoading) {
    return <PageSkeleton />
  }

  const totalInvoiced = (invoicesPage?.data ?? []).reduce((sum, i) => sum + i.amount, 0)
  const totalInputCosts = (expensesPage?.data ?? []).reduce((sum, e) => sum + e.amount, 0) + (payablesPage?.data ?? []).reduce((sum, p) => sum + p.amount, 0)

  const outputGst = taxPortion(totalInvoiced)
  const inputCredit = taxPortion(totalInputCosts)
  const netPayable = outputGst - inputCredit

  return (
    <div>
      <PageHeader title="GST / VAT" description="Tax liability and input credit, estimated from billed revenue and recorded costs at the standard 18% rate." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 mb-4">
        <KpiCard label="Output GST" value={formatCurrency(outputGst)} icon={Landmark} accent="chart-1" />
        <KpiCard label="Input Tax Credit" value={formatCurrency(inputCredit)} icon={ReceiptText} accent="chart-2" />
        <KpiCard label={netPayable >= 0 ? 'Net Payable' : 'Net Credit'} value={formatCurrency(Math.abs(netPayable))} icon={TrendingUp} accent="chart-4" />
        <KpiCard label="Standard Rate" value={`${GST_RATE}%`} icon={Percent} accent="chart-3" />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">How this is calculated</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          <p>Output GST is the {GST_RATE}% tax portion of {formatCurrency(totalInvoiced)} in total invoiced revenue.</p>
          <p className="mt-1">Input Tax Credit is the {GST_RATE}% tax portion of {formatCurrency(totalInputCosts)} in recorded expenses and vendor payables.</p>
          <p className="mt-3">This is an estimate for internal tracking, not a filed return. Actual GSTR-1/GSTR-3B filings are submitted on the government GST portal and aren't tracked in this system.</p>
        </CardContent>
      </Card>
    </div>
  )
}
