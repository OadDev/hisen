<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Payable;
use App\Models\PurchaseOrder;
use App\Models\SalesOrder;
use App\Models\ServiceTicket;
use App\Models\StockItem;
use App\Models\WorkOrder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * One consolidated endpoint for the Reports page's charts, computed from real
 * data. Grouping is done in PHP rather than with raw SQL date functions
 * (DATE_FORMAT vs strftime) so the same code works on both MySQL (production)
 * and SQLite (local/dev) -- the row counts here are small enough that this
 * costs nothing in practice.
 */
class ReportController extends Controller
{
    public function index()
    {
        $months = $this->lastMonths(6);

        return [
            'revenueTrend' => $this->monthlySum(SalesOrder::query(), 'order_date', 'order_value', $months),
            'topCustomersByRevenue' => Customer::query()->orderByDesc('lifetime_value')->take(8)->get(['name', 'lifetime_value'])
                ->map(fn ($c) => ['name' => $c->name, 'value' => (float) $c->lifetime_value])->values(),
            'productionOutput' => $this->monthlyCount(WorkOrder::query()->where('status', 'completed'), 'due_date', $months),
            'purchaseSpend' => $this->monthlySum(PurchaseOrder::query(), 'order_date', 'total_value', $months),
            'serviceTickets' => $this->serviceTicketTrend($months),
            'cashFlow' => $this->cashFlow($months),
            'stockByCategory' => StockItem::query()->selectRaw('category, sum(quantity) as qty')->groupBy('category')
                ->get()->map(fn ($r) => ['category' => $r->category ?? 'Uncategorized', 'quantity' => (int) $r->qty])->values(),
        ];
    }

    /** @return Collection<int, Carbon> the first day of each of the last $count months, oldest first. */
    private function lastMonths(int $count): Collection
    {
        return collect(range($count - 1, 0))->map(fn ($i) => now()->subMonths($i)->startOfMonth());
    }

    private function monthlySum($query, string $dateColumn, string $amountColumn, Collection $months): Collection
    {
        $rows = $query->where($dateColumn, '>=', $months->first())->get([$dateColumn, $amountColumn]);
        $byMonth = $rows->groupBy(fn ($r) => Carbon::parse($r->$dateColumn)->format('Y-m'));

        return $months->map(fn ($m) => [
            'month' => $m->format('M Y'),
            'value' => (float) ($byMonth->get($m->format('Y-m'), collect())->sum(fn ($r) => (float) $r->$amountColumn)),
        ]);
    }

    private function monthlyCount($query, string $dateColumn, Collection $months): Collection
    {
        $rows = $query->where($dateColumn, '>=', $months->first())->get([$dateColumn]);
        $byMonth = $rows->groupBy(fn ($r) => Carbon::parse($r->$dateColumn)->format('Y-m'));

        return $months->map(fn ($m) => [
            'month' => $m->format('M Y'),
            'value' => $byMonth->get($m->format('Y-m'), collect())->count(),
        ]);
    }

    private function serviceTicketTrend(Collection $months): Collection
    {
        $opened = ServiceTicket::query()->where('created_at', '>=', $months->first())->get(['created_at']);
        $resolved = ServiceTicket::query()->whereIn('status', ['resolved', 'closed'])->where('updated_at', '>=', $months->first())->get(['updated_at']);

        $openedByMonth = $opened->groupBy(fn ($r) => Carbon::parse($r->created_at)->format('Y-m'));
        $resolvedByMonth = $resolved->groupBy(fn ($r) => Carbon::parse($r->updated_at)->format('Y-m'));

        return $months->map(fn ($m) => [
            'month' => $m->format('M Y'),
            'opened' => $openedByMonth->get($m->format('Y-m'), collect())->count(),
            'resolved' => $resolvedByMonth->get($m->format('Y-m'), collect())->count(),
        ]);
    }

    private function cashFlow(Collection $months): Collection
    {
        $inflows = Invoice::query()->where('issued_date', '>=', $months->first())->get(['issued_date', 'amount_paid']);
        $expenses = Expense::query()->where('expense_date', '>=', $months->first())->get(['expense_date', 'amount']);
        $payables = Payable::query()->where('due_date', '>=', $months->first())->get(['due_date', 'amount']);

        $inflowByMonth = $inflows->groupBy(fn ($r) => Carbon::parse($r->issued_date)->format('Y-m'));
        $expenseByMonth = $expenses->groupBy(fn ($r) => Carbon::parse($r->expense_date)->format('Y-m'));
        $payableByMonth = $payables->groupBy(fn ($r) => Carbon::parse($r->due_date)->format('Y-m'));

        return $months->map(function ($m) use ($inflowByMonth, $expenseByMonth, $payableByMonth) {
            $key = $m->format('Y-m');

            return [
                'month' => $m->format('M Y'),
                'inflow' => (float) $inflowByMonth->get($key, collect())->sum(fn ($r) => (float) $r->amount_paid),
                'outflow' => (float) $expenseByMonth->get($key, collect())->sum(fn ($r) => (float) $r->amount)
                    + (float) $payableByMonth->get($key, collect())->sum(fn ($r) => (float) $r->amount),
            ];
        });
    }
}
