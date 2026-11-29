<?php

namespace App\Mail;

use App\Models\CustomerBranch;
use App\Models\Quotation;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class QuotationMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Quotation $quotation,
        public array $totals,
        public ?CustomerBranch $headOffice,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Quotation {$this->quotation->code} from Hisen Machinery",
        );
    }

    public function content(): Content
    {
        return new Content(view: 'emails.quotation');
    }

    public function attachments(): array
    {
        $pdf = Pdf::loadView('pdf.quotation', [
            'quotation' => $this->quotation,
            'headOffice' => $this->headOffice,
            ...$this->totals,
        ]);

        return [
            Attachment::fromData(fn () => $pdf->output(), "{$this->quotation->code}.pdf")
                ->withMime('application/pdf'),
        ];
    }
}
