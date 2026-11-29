<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerAmcContractResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->code,
            'machine' => $this->machine,
            'serialNumber' => $this->serial_number,
            'startDate' => $this->start_date,
            'endDate' => $this->end_date,
            'visitsPerYear' => $this->visits_per_year,
            'visitsCompleted' => $this->visits_completed,
            'value' => (float) $this->value,
            'status' => $this->status,
        ];
    }
}
