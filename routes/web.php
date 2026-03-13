<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AttendanceQrController;
use App\Http\Controllers\AttendanceRecordController;
use App\Http\Controllers\AttendanceDashboardController;
use App\Http\Controllers\AttendanceSettingController;
use App\Http\Controllers\EmployeeController;

Route::get('/', function () {
    return view('app');
});

Route::post('/auth/login', [AuthController::class, 'login']);
Route::get('/auth/me', [AuthController::class, 'me']);
Route::post('/auth/logout', [AuthController::class, 'logout']);

Route::get('/qr-absensi/{code}', [AttendanceQrController::class, 'qrAbsensiRedirect']);

Route::middleware('auth')->group(function () {
    Route::put('/auth/me', [AuthController::class, 'updateMe']);

    Route::get('/attendance/qr-codes', [AttendanceQrController::class, 'index']);
    Route::post('/attendance/qr-codes', [AttendanceQrController::class, 'store']);
    Route::get('/attendance/qr-codes/{attendanceQrCode}', [AttendanceQrController::class, 'show']);
    Route::get('/attendance/qr-codes/{attendanceQrCode}/records', [AttendanceRecordController::class, 'byQr']);
    Route::put('/attendance/qr-codes/{attendanceQrCode}', [AttendanceQrController::class, 'update']);
    Route::delete('/attendance/qr-codes/{attendanceQrCode}', [AttendanceQrController::class, 'destroy']);
    Route::post('/attendance/qr-codes/scan', [AttendanceQrController::class, 'scan']);

    Route::get('/attendance/today-status', [AttendanceRecordController::class, 'todayStatus']);
    Route::get('/attendance/my-records', [AttendanceRecordController::class, 'my']);
    Route::get('/attendance/records', [AttendanceRecordController::class, 'index']);
    Route::post('/admin/attendance/manual', [AttendanceRecordController::class, 'manual']);
    Route::post('/admin/attendance/auto-alpa', [AttendanceRecordController::class, 'autoAlpa']);
    Route::post('/attendance/records/{attendanceRecord}/verify', [AttendanceRecordController::class, 'verify']);

    Route::get('/admin/employees', [EmployeeController::class, 'index']);
    Route::post('/admin/employees', [EmployeeController::class, 'store']);
    Route::put('/admin/employees/{user}', [EmployeeController::class, 'update']);
    Route::delete('/admin/employees/{user}', [EmployeeController::class, 'destroy']);

    Route::get('/admin/attendance-settings', [AttendanceSettingController::class, 'show']);
    Route::put('/admin/attendance-settings', [AttendanceSettingController::class, 'update']);

    Route::get('/admin/dashboard/stats', [AttendanceDashboardController::class, 'stats']);
});

Route::get('{any}', function () {
    return view('app');
})->where('any', '.*');
