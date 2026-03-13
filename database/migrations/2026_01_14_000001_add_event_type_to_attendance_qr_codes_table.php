<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_qr_codes', function (Blueprint $table) {
            $table->string('event_type')->nullable()->index()->after('code');
        });
    }

    public function down(): void
    {
        Schema::table('attendance_qr_codes', function (Blueprint $table) {
            $table->dropColumn('event_type');
        });
    }
};
