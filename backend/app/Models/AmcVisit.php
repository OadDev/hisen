<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AmcVisit extends Model
{
    protected $fillable = ['amc_contract_id', 'scheduled_date', 'completed_date', 'status', 'notes', 'engineer_id'];

    protected function casts(): array
    {
        return [
            'scheduled_date' => 'date',
            'completed_date' => 'date',
        ];
    }

    public function amcContract(): BelongsTo
    {
        return $this->belongsTo(AmcContract::class);
    }

    public function engineer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'engineer_id');
    }
}
