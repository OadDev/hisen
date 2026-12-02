<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\CrudsSimpleResource;
use App\Http\Controllers\Controller;
use App\Http\Resources\CustomerAmcContractResource;
use App\Http\Resources\CustomerServiceTicketResource;
use App\Models\Customer;
use App\Models\InstalledMachine;
use Illuminate\Http\Request;

class InstalledMachineController extends Controller
{
    use CrudsSimpleResource;

    protected function modelClass(): string
    {
        return InstalledMachine::class;
    }

    protected function with(): array
    {
        return ['customer'];
    }

    protected function searchable(): array
    {
        return ['product_name', 'serial_number'];
    }

    protected function auditModule(): string
    {
        return 'Machine Tracking';
    }

    protected function rules(bool $isUpdate): array
    {
        $required = $isUpdate ? 'sometimes' : 'required';

        return [
            // Accepts the customer's code (e.g. "CUS-1047"), not the numeric id -- see
            // QuotationController::store() for why: CustomerResource never exposes it.
            'customer_id' => [$required, 'exists:customers,code'],
            'product_name' => [$required, 'string'],
            'serial_number' => [$required, 'string'],
            'installed_on' => [$required, 'date'],
            'warranty_ends_on' => [$required, 'date'],
            'amc_active' => ['nullable', 'boolean'],
            'status' => ['nullable', 'in:operational,under-service,decommissioned'],
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules(false));
        $data['customer_id'] = Customer::where('code', $data['customer_id'])->firstOrFail()->id;
        $machine = InstalledMachine::create($data);

        return response()->json($machine->fresh($this->with()), 201);
    }

    public function show(string $id)
    {
        $machine = InstalledMachine::with([
            'customer',
            'amcContracts' => fn ($q) => $q->latest(),
            'serviceTickets' => fn ($q) => $q->with('engineer')->latest(),
        ])->findOrFail($id);

        return [
            'id' => $machine->id,
            'productName' => $machine->product_name,
            'serialNumber' => $machine->serial_number,
            'installedOn' => $machine->installed_on,
            'warrantyEndsOn' => $machine->warranty_ends_on,
            'amcActive' => $machine->amc_active,
            'status' => $machine->status,
            'customer' => $machine->customer,
            'amcContracts' => CustomerAmcContractResource::collection($machine->amcContracts),
            'serviceTickets' => CustomerServiceTicketResource::collection($machine->serviceTickets),
        ];
    }
}
