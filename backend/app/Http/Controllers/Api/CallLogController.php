<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CallLog;
use App\Models\Lead;
use Illuminate\Http\Request;

class CallLogController extends Controller
{
    public function store(Request $request, string $code)
    {
        $lead = Lead::where('code', $code)->firstOrFail();

        $data = $request->validate([
            'call_type' => ['required', 'in:incoming,outgoing'],
            'occurred_at' => ['required', 'date'],
            'duration_minutes' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string'],
            'outcome' => ['required', 'in:'.implode(',', CallLog::OUTCOMES)],
            'next_follow_up' => ['nullable', 'date'],
        ]);

        $callLog = CallLog::create([
            ...$data,
            'lead_id' => $lead->id,
            'created_by' => $request->user()?->id,
        ]);

        // Reuses the lead's existing next-follow-up field (and the Follow-ups
        // views already built around it) instead of a separate reminder system.
        if (! empty($data['next_follow_up'])) {
            $lead->update(['next_follow_up' => $data['next_follow_up']]);
        }

        AuditLog::record('Logged call', "Call with {$lead->contact_name} ({$lead->company})", 'CRM', $request->user()?->id);

        return response()->json($callLog->load('creator'), 201);
    }
}
