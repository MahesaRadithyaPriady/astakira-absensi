<?php

namespace App\Http\Controllers;

use App\Models\AttendanceSetting;
use Illuminate\Http\Request;

class AttendanceSettingController extends Controller
{
    public function show(Request $request)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        $settings = AttendanceSetting::query()->orderBy('id')->first();
        if (! $settings) {
            $settings = AttendanceSetting::create([
                'timezone' => (string) config('attendance.timezone', 'Asia/Jakarta'),
                'qr_windows' => (array) config('attendance.qr_windows', []),
            ]);
        }

        return response()->json([
            'ok' => true,
            'item' => [
                'id' => $settings->id,
                'timezone' => $settings->timezone,
                'qr_windows' => $settings->qr_windows,
            ],
        ]);
    }

    public function update(Request $request)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        $data = $request->validate([
            'timezone' => ['required', 'string', 'max:100'],
            'qr_windows' => ['nullable', 'array'],
            'qr_windows.*.start' => ['nullable', 'string', 'regex:/^\d{2}:\d{2}$/'],
            'qr_windows.*.end' => ['nullable', 'string', 'regex:/^\d{2}:\d{2}$/'],
        ]);

        $settings = AttendanceSetting::query()->orderBy('id')->first();
        if (! $settings) {
            $settings = new AttendanceSetting();
        }

        $settings->timezone = (string) $data['timezone'];
        $settings->qr_windows = $data['qr_windows'] ?? [];
        $settings->save();

        return response()->json([
            'ok' => true,
            'item' => [
                'id' => $settings->id,
                'timezone' => $settings->timezone,
                'qr_windows' => $settings->qr_windows,
            ],
        ]);
    }
}
