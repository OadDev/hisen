<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerQuotationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->code,
            'status' => $this->status,
            'priority' => $this->priority,
            'currency' => $this->currency,
            'total' => (float) $this->total(),
            'validUntil' => $this->valid_until,
            'createdAt' => $this->created_at,
        ];
    }
}
