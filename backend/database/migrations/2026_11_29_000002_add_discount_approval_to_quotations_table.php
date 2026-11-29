<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->enum('discount_approval_status', ['none', 'pending', 'approved', 'rejected'])->default('none')->after('discount_pct');
            $table->foreignId('discount_approved_by')->nullable()->after('discount_approval_status')->constrained('users')->nullOnDelete();
            $table->timestamp('discount_approved_at')->nullable()->after('discount_approved_by');
        });
    }

    public function down(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('discount_approved_by');
            $table->dropColumn(['discount_approval_status', 'discount_approved_at']);
        });
    }
};
