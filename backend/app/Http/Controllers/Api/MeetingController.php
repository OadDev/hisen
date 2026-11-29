<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Lead;
use App\Models\Meeting;
use Illuminate\Http\Request;

class MeetingController extends Controller
{
    public function store(Request $request, string $code)
    {
        $lead = Lead::where('code', $code)->firstOrFail();

        $data = $request->validate([
            'title' => ['required', 'string'],
            'scheduled_at' => ['required', 'date'],
            'meeting_link' => ['nullable', 'string', 'max:2048'],
            'notes' => ['nullable', 'string'],
        ]);

        $meeting = Meeting::create([
            ...$data,
            'lead_id' => $lead->id,
            'status' => 'scheduled',
            'created_by' => $request->user()?->id,
        ]);

        $lead->update(['next_follow_up' => $data['scheduled_at']]);

        AuditLog::record('Scheduled meeting', "{$data['title']} with {$lead->contact_name} ({$lead->company})", 'CRM', $request->user()?->id);

        return response()->json($meeting->load('creator'), 201);
    }

    public function update(Request $request, string $code, Meeting $meeting)
    {
        abort_unless($meeting->lead && $meeting->lead->code === $code, 404);

        $data = $request->validate([
            'status' => ['required', 'in:scheduled,completed,cancelled'],
        ]);

        $meeting->update($data);

        return $meeting->fresh('creator');
    }
}
