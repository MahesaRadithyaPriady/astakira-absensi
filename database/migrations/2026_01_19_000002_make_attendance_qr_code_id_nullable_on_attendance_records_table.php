<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            $table->dropUnique('attendance_records_user_qr_unique');
            $table->dropForeign(['attendance_qr_code_id']);
        });

        Schema::table('attendance_records', function (Blueprint $table) {
            $table->foreignId('attendance_qr_code_id')->nullable()->change();
        });

        Schema::table('attendance_records', function (Blueprint $table) {
            $table->foreign('attendance_qr_code_id')->references('id')->on('attendance_qr_codes');
            $table->unique(['user_id', 'attendance_qr_code_id'], 'attendance_records_user_qr_unique');
        });
    }

    public function down(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            $table->dropUnique('attendance_records_user_qr_unique');
            $table->dropForeign(['attendance_qr_code_id']);
        });

        Schema::table('attendance_records', function (Blueprint $table) {
            $table->foreignId('attendance_qr_code_id')->nullable(false)->change();
        });

        Schema::table('attendance_records', function (Blueprint $table) {
            $table->foreign('attendance_qr_code_id')->references('id')->on('attendance_qr_codes');
            $table->unique(['user_id', 'attendance_qr_code_id'], 'attendance_records_user_qr_unique');
        });
    }
};
