<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        @page { margin: 28px 36px; }
        body { font-family: Helvetica, Arial, sans-serif; font-size: 11px; color: #1a1a1a; }
        .header { width: 100%; margin-bottom: 18px; }
        .header td { vertical-align: top; }
        .brand { font-size: 20px; font-weight: bold; color: #1e3a8a; }
        .tagline { font-size: 10px; color: #666; margin-top: 2px; }
        .doc-title { font-size: 16px; font-weight: bold; text-align: right; }
        .doc-meta { text-align: right; color: #444; margin-top: 4px; }
        .section-title { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #888; margin-bottom: 4px; }
        .box { border: 1px solid #ddd; border-radius: 4px; padding: 10px 12px; margin-bottom: 16px; }
        .cols { width: 100%; margin-bottom: 16px; }
        .cols td { vertical-align: top; width: 50%; }
        .cols td.right-box { padding-left: 10px; }
        table.items { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        table.items th { background: #f1f5f9; text-align: left; padding: 7px 8px; font-size: 10px; text-transform: uppercase; color: #555; border-bottom: 1px solid #ddd; }
        table.items td { padding: 7px 8px; border-bottom: 1px solid #eee; font-size: 11px; }
        table.items td.num, table.items th.num { text-align: right; }
        table.totals { width: 260px; margin-left: auto; border-collapse: collapse; }
        table.totals td { padding: 4px 0; font-size: 11px; }
        table.totals td.label { color: #666; }
        table.totals td.num { text-align: right; }
        table.totals tr.total td { border-top: 1.5px solid #1a1a1a; font-size: 13px; font-weight: bold; padding-top: 8px; }
        table.shipdetails { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        table.shipdetails td { padding: 4px 0; font-size: 11px; }
        table.shipdetails td.label { color: #666; width: 140px; }
        .footer-note { margin-top: 24px; font-size: 9.5px; color: #888; }
        .declaration { margin-top: 20px; font-size: 10px; }
        .signature { margin-top: 50px; font-size: 10px; }
        .signature .line { border-top: 1px solid #999; width: 200px; margin-top: 40px; padding-top: 4px; }
    </style>
</head>
<body>
    <table class="header">
        <tr>
            <td>
                <div class="brand">Hisen Machinery</div>
                <div class="tagline">Industrial Machinery Manufacturing &middot; Export Division</div>
            </td>
            <td>
                <div class="doc-title">COMMERCIAL INVOICE</div>
                <div class="doc-meta">
                    {{ $shipment->code }}<br>
                    Order {{ $salesOrder->code }}<br>
                    Issued {{ $shipment->created_at->format('d M Y') }}
                </div>
            </td>
        </tr>
    </table>

    <table class="cols">
        <tr>
            <td>
                <div class="box">
                    <div class="section-title">Seller / Exporter</div>
                    <strong>Hisen Machinery</strong><br>
                    India<br>
                    Country of Origin: India
                </div>
            </td>
            <td class="right-box">
                <div class="box">
                    <div class="section-title">Buyer / Consignee</div>
                    <strong>{{ $customer->name ?? 'Unknown customer' }}</strong><br>
                    {{ $customer->industry ?? '' }}
                    @if($headOffice)
                        <br>{{ $headOffice->address }}, {{ $headOffice->city }}, {{ $headOffice->state }}, {{ $headOffice->country }}
                    @endif
                    @if($customer->gstin ?? false)
                        <br>GSTIN: {{ $customer->gstin }}
                    @endif
                </div>
            </td>
        </tr>
    </table>

    <table class="shipdetails">
        <tr>
            <td class="label">Destination</td>
            <td>{{ $shipment->destination ?? '—' }}</td>
            <td class="label">Mode of Shipment</td>
            <td style="text-transform: capitalize">{{ $shipment->mode }}</td>
        </tr>
        <tr>
            <td class="label">Container No.</td>
            <td>{{ $shipment->container_no ?? '—' }}</td>
            <td class="label">ETA</td>
            <td>{{ $shipment->eta ? \Illuminate\Support\Carbon::parse($shipment->eta)->format('d M Y') : '—' }}</td>
        </tr>
    </table>

    <table class="items">
        <thead>
            <tr>
                <th>Description of Goods</th>
                <th>HSN</th>
                <th class="num">Qty</th>
                <th class="num">Unit Price</th>
                <th class="num">Amount</th>
            </tr>
        </thead>
        <tbody>
            @foreach($lineItems as $item)
                <tr>
                    <td>{{ $item->product_name }}</td>
                    <td>{{ $item->product->hsn ?? '—' }}</td>
                    <td class="num">{{ $item->quantity }}</td>
                    <td class="num">{{ number_format($item->unit_price, 2) }}</td>
                    <td class="num">{{ number_format($item->quantity * $item->unit_price * (1 - $item->discount_pct / 100), 2) }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="totals">
        <tr class="total">
            <td class="label">Total Invoice Value ({{ $salesOrder->currency }})</td>
            <td class="num">{{ number_format($salesOrder->order_value, 2) }}</td>
        </tr>
    </table>

    <div class="declaration">
        We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
    </div>

    <div class="signature">
        <div class="line">Authorised Signatory, Hisen Machinery</div>
    </div>

    <div class="footer-note">
        This commercial invoice is generated for export documentation purposes against Sales Order {{ $salesOrder->code }} / Shipment {{ $shipment->code }}.
    </div>
</body>
</html>
