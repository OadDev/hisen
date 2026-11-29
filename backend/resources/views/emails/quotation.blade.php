<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
</head>
<body style="font-family: Helvetica, Arial, sans-serif; color: #1a1a1a; font-size: 14px; line-height: 1.6;">
    <p style="font-size: 18px; font-weight: bold; color: #1e3a8a; margin-bottom: 0;">Hisen Machinery</p>
    <p style="color: #666; font-size: 12px; margin-top: 2px;">Enterprise ERP &middot; Industrial Machinery Manufacturing</p>

    <p>Dear {{ $quotation->customer?->name ?? 'Customer' }},</p>

    <p>
        Please find attached quotation <strong>{{ $quotation->code }}</strong>
        for your reference.
    </p>

    <table style="border-collapse: collapse; margin: 16px 0;">
        <tr>
            <td style="padding: 4px 16px 4px 0; color: #666;">Quotation No.</td>
            <td style="padding: 4px 0; font-weight: bold;">{{ $quotation->code }}</td>
        </tr>
        <tr>
            <td style="padding: 4px 16px 4px 0; color: #666;">Valid Until</td>
            <td style="padding: 4px 0;">{{ optional($quotation->valid_until)->format('d M Y') }}</td>
        </tr>
        <tr>
            <td style="padding: 4px 16px 4px 0; color: #666;">Total Amount</td>
            <td style="padding: 4px 0; font-weight: bold;">{{ $quotation->currency }} {{ number_format($totals['total'], 2) }}</td>
        </tr>
    </table>

    <p>If you have any questions about this quotation, feel free to reach out to us.</p>

    <p>Thank you for your business.</p>

    <p style="margin-top: 24px;">
        Regards,<br>
        Hisen Machinery
    </p>
</body>
</html>
