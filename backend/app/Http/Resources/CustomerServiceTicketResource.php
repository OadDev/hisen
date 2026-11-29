<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerServiceTicketResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->code,
            'subject' => $this->subject,
            'machine' => $this->machine,
            'priority' => $this->priority,
            'status' => $this->status,
            'engineer' => $this->whenLoaded('engineer', fn () => $this->engineer?->name),
            'slaDueAt' => $this->sla_due_at,
            'feedbackRating' => $this->feedback_rating,
        ];
    }
}
