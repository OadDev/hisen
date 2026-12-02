<?php

use App\Models\Customer;
use App\Models\ServiceTicket;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_tickets', function (Blueprint $table) {
            $table->foreignId('installed_machine_id')->nullable()->after('machine')->constrained()->nullOnDelete();
        });

        // Backfill existing tickets: ServiceSeeder always set the `machine` text field
        // from the customer's first installed machine, so that's the match to restore
        // a real foreign key for seeded data. Tickets created after this migration are
        // expected to set installed_machine_id directly.
        ServiceTicket::whereNull('installed_machine_id')->whereNotNull('machine')->get()
            ->groupBy('customer_id')
            ->each(function ($tickets, $customerId) {
                $machine = Customer::find($customerId)?->installedMachines()->first();
                if (! $machine) {
                    return;
                }

                ServiceTicket::whereIn('id', $tickets->pluck('id'))
                    ->where('machine', $machine->product_name)
                    ->update(['installed_machine_id' => $machine->id]);
            });
    }

    public function down(): void
    {
        Schema::table('service_tickets', function (Blueprint $table) {
            $table->dropConstrainedForeignId('installed_machine_id');
        });
    }
};
