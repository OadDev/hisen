<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\CrudsSimpleResource;
use App\Http\Controllers\Controller;
use App\Models\Shipment;
use App\Traits\GeneratesCode;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class ShipmentController extends Controller
{
    use CrudsSimpleResource, GeneratesCode;

    protected function modelClass(): string
    {
        return Shipment::class;
    }

    protected function with(): array
    {
        return ['salesOrder.customer'];
    }

    protected function auditModule(): string
    {
        return 'Dispatch';
    }

    protected function rules(bool $isUpdate): array
    {
        $required = $isUpdate ? 'sometimes' : 'required';

        return [
            'sales_order_id' => [$required, 'exists:sales_orders,id'],
            'destination' => ['nullable', 'string'],
            'container_no' => ['nullable', 'string'],
            'mode' => ['nullable', 'in:road,sea,air'],
            'status' => ['nullable', 'in:packing,ready,in-transit,delivered'],
            'dispatch_date' => ['nullable', 'date'],
            'eta' => ['nullable', 'date'],
            'export_docs_ready' => ['nullable', 'boolean'],
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules(false));
        $data['code'] = self::nextCode(Shipment::class, 'SHP', 8800);

        return response()->json(Shipment::create($data)->load($this->with()), 201);
    }

    public function pdf(string $code)
    {
        $shipment = Shipment::where('code', $code)
            ->with(['salesOrder.customer.branches', 'salesOrder.quotation.lineItems.product'])
            ->firstOrFail();

        $salesOrder = $shipment->salesOrder;
        $customer = $salesOrder->customer;
        $headOffice = $customer?->branches->firstWhere('is_head_office', true) ?? $customer?->branches->first();
        $lineItems = $salesOrder->quotation?->lineItems ?? collect();

        $pdf = Pdf::loadView('pdf.export-invoice', [
            'shipment' => $shipment,
            'salesOrder' => $salesOrder,
            'customer' => $customer,
            'headOffice' => $headOffice,
            'lineItems' => $lineItems,
        ]);

        if (! $shipment->export_docs_ready) {
            $shipment->update(['export_docs_ready' => true]);
        }

        return $pdf->stream("{$shipment->code}-commercial-invoice.pdf");
    }
}
