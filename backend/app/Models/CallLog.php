<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CallLog extends Model
{
    public const OUTCOMES = [
        'interested',
        'follow-up-required',
        'quotation-sent',
        'order-confirmed',
        'complaint-registered',
        'service-scheduled',
        'closed',
    ];

    protected $fillable = ['lead_id', 'call_type', 'occurred_at', 'duration_minutes', 'notes', 'outcome', 'next_follow_up', 'created_by'];

    protected function casts(): array
    {
        return [
            'occurred_at' => 'datetime',
            'next_follow_up' => 'datetime',
        ];
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
