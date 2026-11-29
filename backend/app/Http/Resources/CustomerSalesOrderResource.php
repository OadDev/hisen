<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerSalesOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->code,
            'status' => $this->status,
            'paymentStatus' => $this->payment_status,
            'orderValue' => (float) $this->order_value,
            'advancePaid' => (float) $this->advance_paid,
            'currency' => $this->currency,
            'orderDate' => $this->order_date,
            'expectedDispatch' => $this->expected_dispatch,
        ];
    }
}
