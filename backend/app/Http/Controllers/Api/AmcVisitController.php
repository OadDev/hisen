<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AmcContract;
use App\Models\AmcVisit;
use App\Models\AuditLog;
use Illuminate\Http\Request;

class AmcVisitController extends Controller
{
    public function store(Request $request, string $code)
    {
        $contract = AmcContract::where('code', $code)->firstOrFail();

        $data = $request->validate([
            'scheduled_date' => ['required', 'date'],
            'engineer_id' => ['nullable', 'exists:users,id'],
            'notes' => ['nullable', 'string'],
        ]);

        $visit = AmcVisit::create([
            ...$data,
            'amc_contract_id' => $contract->id,
            'status' => 'scheduled',
        ]);

        AuditLog::record('Scheduled visit', "AMC {$contract->code} on {$data['scheduled_date']}", 'Service', $request->user()?->id);

        return response()->json($visit->load('engineer'), 201);
    }

    public function update(Request $request, AmcVisit $amcVisit)
    {
        $data = $request->validate([
            'status' => ['required', 'in:scheduled,completed,missed'],
            'notes' => ['nullable', 'string'],
        ]);

        $wasCompleted = $amcVisit->status === 'completed';

        $amcVisit->update([
            ...$data,
            'completed_date' => $data['status'] === 'completed' ? now() : null,
        ]);

        // Keeps the contract's summary counter (shown in the AMC list) in step with
        // the detailed visit log, without double-counting a visit already completed.
        if ($data['status'] === 'completed' && ! $wasCompleted) {
            $contract = $amcVisit->amcContract;
            $contract->update(['visits_completed' => min($contract->visits_completed + 1, $contract->visits_per_year)]);
        } elseif ($data['status'] !== 'completed' && $wasCompleted) {
            $contract = $amcVisit->amcContract;
            $contract->update(['visits_completed' => max($contract->visits_completed - 1, 0)]);
        }

        AuditLog::record('Updated visit', "AMC {$amcVisit->amcContract->code} visit #{$amcVisit->id}", 'Service', $request->user()?->id);

        return $amcVisit->fresh('engineer');
    }
}
