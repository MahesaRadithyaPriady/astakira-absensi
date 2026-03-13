<?php

namespace App\Http\Controllers;

use App\Models\AttendanceQrCode;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSetting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class AttendanceRecordController extends Controller
{
    private function normalizeAttendanceStatus(?string $status): string
    {
        $s = strtolower(trim((string) $status));
        $allowed = ['hadir', 'izin', 'sakit', 'cuti', 'alpa'];
        return in_array($s, $allowed, true) ? $s : 'hadir';
    }

    private function normalizeEventType(?string $eventType): string
    {
        $t = strtolower(trim((string) $eventType));
        $allowed = ['kedatangan', 'istirahat', 'pulang'];
        return in_array($t, $allowed, true) ? $t : '';
    }

    private function getSettingsTimezoneAndWindows(): array
    {
        $settings = AttendanceSetting::query()->orderBy('id')->first();
        $tz = (string) ($settings?->timezone ?: config('attendance.timezone', 'Asia/Jakarta'));
        $windows = (array) ($settings?->qr_windows ?: config('attendance.qr_windows', []));

        return [$tz, $windows];
    }

    public function todayStatus(Request $request)
    {
        $user = $request->user();
        if (! $user) {
            return response()->json([
                'ok' => false,
                'message' => 'Unauthorized.',
            ], 401);
        }

        $settings = AttendanceSetting::query()->orderBy('id')->first();
        $tz = (string) ($settings?->timezone ?: config('attendance.timezone', 'Asia/Jakarta'));

        $windows = (array) ($settings?->qr_windows ?: config('attendance.qr_windows', []));

        $now = now($tz);
        $today = $now->toDateString();
        $start = $now->copy()->startOfDay();
        $end = $now->copy()->endOfDay();

        $first = AttendanceRecord::query()
            ->where('user_id', $user->id)
            ->whereBetween('scanned_at', [$start->copy()->timezone(config('app.timezone'))->toDateTimeString(), $end->copy()->timezone(config('app.timezone'))->toDateTimeString()])
            ->orderBy('scanned_at')
            ->first();

        $isSunday = $now->dayOfWeekIso === 7;

        $labels = [
            'kedatangan' => 'Kedatangan',
            'istirahat' => 'Istirahat',
            'pulang' => 'Pulang',
        ];

        $parsedWindows = [];
        foreach ($windows as $type => $window) {
            $type = (string) $type;
            $w = is_array($window) ? $window : [];
            $s = isset($w['start']) ? (string) $w['start'] : '';
            $e = isset($w['end']) ? (string) $w['end'] : '';
            if (! $s || ! $e) continue;

            try {
                $sAt = Carbon::parse($today.' '.$s.':00', $tz);
                $eAt = Carbon::parse($today.' '.$e.':00', $tz);
            } catch (\Throwable) {
                continue;
            }

            $parsedWindows[] = [
                'type' => $type,
                'label' => $labels[$type] ?? ucfirst($type),
                'start' => $s,
                'end' => $e,
                'start_at' => $sAt,
                'end_at' => $eAt,
            ];
        }

        usort($parsedWindows, fn ($a, $b) => $a['start_at'] <=> $b['start_at']);

        $windowStatus = 'unknown';
        $currentWindow = null;
        $nextWindow = null;

        foreach ($parsedWindows as $w) {
            if ($now->between($w['start_at'], $w['end_at'])) {
                $windowStatus = 'open';
                $currentWindow = $w;
                break;
            }
        }

        if ($windowStatus !== 'open') {
            foreach ($parsedWindows as $w) {
                if ($now->lt($w['start_at'])) {
                    $nextWindow = $w;
                    $windowStatus = 'not_started';
                    break;
                }
            }
        }

        if ($windowStatus === 'unknown') {
            if (count($parsedWindows)) {
                $windowStatus = 'finished';
            } else {
                $windowStatus = 'no_schedule';
            }
        }

        $notice = null;
        if ($isSunday) {
            $notice = 'Hari Minggu libur.';
        } elseif ($first) {
            $notice = 'Terima kasih, absensi hari ini sudah tercatat.';
        } elseif ($windowStatus === 'open' && $currentWindow) {
            $notice = 'Absensi sedang dibuka untuk '.$currentWindow['label'].' ('.$currentWindow['start'].'-'.$currentWindow['end'].').';
        } elseif ($windowStatus === 'not_started' && $nextWindow) {
            $notice = 'Absen belum dimulai. Harap siap-siap absen pada jam '.$nextWindow['label'].' '.$nextWindow['start'].'-'.$nextWindow['end'].'.';
        } elseif ($windowStatus === 'finished') {
            $notice = 'Waktu absensi hari ini sudah selesai.';
        }

        return response()->json([
            'ok' => true,
            'timezone' => $tz,
            'date' => $now->toDateString(),
            'is_sunday' => $isSunday,
            'has_attendance' => (bool) $first,
            'first_scanned_at' => $first?->scanned_at?->toISOString(),
            'window_status' => $windowStatus,
            'current_window' => $currentWindow ? [
                'type' => $currentWindow['type'],
                'label' => $currentWindow['label'],
                'start' => $currentWindow['start'],
                'end' => $currentWindow['end'],
            ] : null,
            'next_window' => $nextWindow ? [
                'type' => $nextWindow['type'],
                'label' => $nextWindow['label'],
                'start' => $nextWindow['start'],
                'end' => $nextWindow['end'],
            ] : null,
            'notice' => $notice,
        ]);
    }

    public function my(Request $request)
    {
        if (! $request->user()) {
            return response()->json([
                'ok' => false,
                'message' => 'Unauthorized.',
            ], 401);
        }

        $items = AttendanceRecord::query()
            ->with(['qrCode', 'verifiedByUser'])
            ->where('user_id', $request->user()->id)
            ->orderByDesc('id')
            ->limit(200)
            ->get();

        return response()->json([
            'ok' => true,
            'items' => $items->map(fn (AttendanceRecord $r) => [
                'id' => $r->id,
                'attendance_qr_code_id' => $r->attendance_qr_code_id,
                'qr' => $r->qrCode ? [
                    'id' => $r->qrCode->id,
                    'code' => $r->qrCode->code,
                    'event_type' => $r->qrCode->event_type,
                    'expires_at' => $r->qrCode->expires_at?->toISOString(),
                ] : null,
                'event_type' => $r->event_type,
                'event_param' => $r->event_param,
                'scanned_at' => $r->scanned_at?->toISOString(),
                'is_verified' => (bool) $r->is_verified,
                'attendance_status' => $r->attendance_status,
                'source' => $r->source,
                'note' => $r->note,
                'verified_by' => $r->verified_by,
                'verified_by_user' => $r->verifiedByUser ? [
                    'id' => $r->verifiedByUser->id,
                    'name' => $r->verifiedByUser->name,
                    'email' => $r->verifiedByUser->email,
                ] : null,
                'verified_at' => $r->verified_at?->toISOString(),
            ]),
        ]);
    }

    public function index(Request $request)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        $items = AttendanceRecord::query()
            ->with(['user', 'qrCode', 'verifiedByUser'])
            ->orderByDesc('id')
            ->limit(200)
            ->get();

        return response()->json([
            'ok' => true,
            'items' => $items->map(fn (AttendanceRecord $r) => [
                'id' => $r->id,
                'user_id' => $r->user_id,
                'user' => $r->user ? [
                    'id' => $r->user->id,
                    'name' => $r->user->name,
                    'email' => $r->user->email,
                    'role' => $r->user->role,
                ] : null,
                'attendance_qr_code_id' => $r->attendance_qr_code_id,
                'event_type' => $r->event_type,
                'event_param' => $r->event_param,
                'scanned_at' => $r->scanned_at?->toISOString(),
                'is_verified' => (bool) $r->is_verified,
                'attendance_status' => $r->attendance_status,
                'source' => $r->source,
                'note' => $r->note,
                'verified_by' => $r->verified_by,
                'verified_by_user' => $r->verifiedByUser ? [
                    'id' => $r->verifiedByUser->id,
                    'name' => $r->verifiedByUser->name,
                    'email' => $r->verifiedByUser->email,
                ] : null,
                'verified_at' => $r->verified_at?->toISOString(),
                'created_at' => $r->created_at?->toISOString(),
            ]),
        ]);
    }

    public function byQr(Request $request, AttendanceQrCode $attendanceQrCode)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        $items = AttendanceRecord::query()
            ->with(['user', 'verifiedByUser'])
            ->where('attendance_qr_code_id', $attendanceQrCode->id)
            ->orderByDesc('id')
            ->limit(200)
            ->get();

        return response()->json([
            'ok' => true,
            'qr' => [
                'id' => $attendanceQrCode->id,
                'code' => $attendanceQrCode->code,
                'event_type' => $attendanceQrCode->event_type,
                'expires_at' => $attendanceQrCode->expires_at?->toISOString(),
            ],
            'items' => $items->map(fn (AttendanceRecord $r) => [
                'id' => $r->id,
                'user_id' => $r->user_id,
                'user' => $r->user ? [
                    'id' => $r->user->id,
                    'name' => $r->user->name,
                    'email' => $r->user->email,
                    'role' => $r->user->role,
                ] : null,
                'event_type' => $r->event_type,
                'event_param' => $r->event_param,
                'scanned_at' => $r->scanned_at?->toISOString(),
                'is_verified' => (bool) $r->is_verified,
                'attendance_status' => $r->attendance_status,
                'source' => $r->source,
                'note' => $r->note,
                'verified_by' => $r->verified_by,
                'verified_by_user' => $r->verifiedByUser ? [
                    'id' => $r->verifiedByUser->id,
                    'name' => $r->verifiedByUser->name,
                    'email' => $r->verifiedByUser->email,
                ] : null,
                'verified_at' => $r->verified_at?->toISOString(),
            ]),
        ]);
    }

    public function manual(Request $request)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        [$tz, $windows] = $this->getSettingsTimezoneAndWindows();

        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'date' => ['required', 'date_format:Y-m-d'],
            'event_type' => ['required', 'string'],
            'attendance_status' => ['required', 'string'],
            'note' => ['nullable', 'string'],
        ]);

        $eventType = $this->normalizeEventType($data['event_type'] ?? null);
        if (! $eventType) {
            return response()->json([
                'ok' => false,
                'message' => 'event_type tidak valid.',
            ], 422);
        }

        $status = $this->normalizeAttendanceStatus($data['attendance_status'] ?? null);
        $dateStr = (string) $data['date'];
        $userId = (int) $data['user_id'];

        $start = Carbon::parse($dateStr.' 00:00:00', $tz)->startOfDay();
        $end = Carbon::parse($dateStr.' 23:59:59', $tz)->endOfDay();

        $record = AttendanceRecord::query()
            ->where('user_id', $userId)
            ->where('event_type', $eventType)
            ->whereBetween('scanned_at', [
                $start->copy()->timezone(config('app.timezone'))->toDateTimeString(),
                $end->copy()->timezone(config('app.timezone'))->toDateTimeString(),
            ])
            ->orderByDesc('id')
            ->first();

        if (! $record) {
            $record = new AttendanceRecord();
            $record->user_id = $userId;
            $record->attendance_qr_code_id = null;
            $record->event_type = $eventType;
            $record->event_param = null;
            $record->scanned_at = $start->copy()->timezone(config('app.timezone'));
        }

        $record->attendance_status = $status;
        $record->source = 'manual';
        $record->note = isset($data['note']) ? (string) $data['note'] : null;
        $record->is_verified = true;
        $record->verified_by = $request->user()->id;
        $record->verified_at = now();
        $record->save();

        return response()->json([
            'ok' => true,
            'item' => [
                'id' => $record->id,
                'user_id' => $record->user_id,
                'event_type' => $record->event_type,
                'scanned_at' => $record->scanned_at?->toISOString(),
                'is_verified' => (bool) $record->is_verified,
                'attendance_status' => $record->attendance_status,
                'source' => $record->source,
                'note' => $record->note,
                'verified_by' => $record->verified_by,
                'verified_at' => $record->verified_at?->toISOString(),
            ],
            'timezone' => $tz,
            'windows' => $windows,
        ]);
    }

    public function autoAlpa(Request $request)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        [$tz, $windows] = $this->getSettingsTimezoneAndWindows();

        $data = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'event_type' => ['nullable', 'string'],
        ]);

        $dateStr = isset($data['date']) ? (string) $data['date'] : now($tz)->toDateString();
        $eventType = isset($data['event_type']) ? $this->normalizeEventType($data['event_type']) : '';

        $types = $eventType ? [$eventType] : ['kedatangan', 'istirahat', 'pulang'];

        $now = now($tz);

        $employees = User::query()->where('role', 'pekerja')->where('status', 'active')->get(['id']);

        $affected = 0;
        foreach ($types as $type) {
            $w = is_array($windows[$type] ?? null) ? (array) $windows[$type] : [];
            $endStr = isset($w['end']) ? (string) $w['end'] : '';
            if (! $endStr) continue;

            try {
                $deadline = Carbon::parse($dateStr.' '.$endStr.':00', $tz);
            } catch (\Throwable) {
                continue;
            }

            if ($now->lt($deadline)) {
                continue;
            }

            $dayStart = Carbon::parse($dateStr.' 00:00:00', $tz)->startOfDay();
            $dayEnd = Carbon::parse($dateStr.' 23:59:59', $tz)->endOfDay();

            foreach ($employees as $emp) {
                $empId = (int) $emp->id;
                $record = AttendanceRecord::query()
                    ->where('user_id', $empId)
                    ->where('event_type', $type)
                    ->whereBetween('scanned_at', [
                        $dayStart->copy()->timezone(config('app.timezone'))->toDateTimeString(),
                        $dayEnd->copy()->timezone(config('app.timezone'))->toDateTimeString(),
                    ])
                    ->orderByDesc('id')
                    ->first();

                if ($record && $record->is_verified) {
                    continue;
                }

                if (! $record) {
                    $record = new AttendanceRecord();
                    $record->user_id = $empId;
                    $record->attendance_qr_code_id = null;
                    $record->event_type = $type;
                    $record->event_param = null;
                    $record->scanned_at = $deadline->copy()->timezone(config('app.timezone'));
                }

                $record->attendance_status = 'alpa';
                $record->source = 'auto';
                $record->note = 'Auto ALPA: melewati batas akhir event.';
                $record->is_verified = true;
                $record->verified_by = null;
                $record->verified_at = now();
                $record->save();

                $affected++;
            }
        }

        return response()->json([
            'ok' => true,
            'date' => $dateStr,
            'timezone' => $tz,
            'affected' => $affected,
        ]);
    }

    public function verify(Request $request, AttendanceRecord $attendanceRecord)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        if ($attendanceRecord->is_verified) {
            return response()->json([
                'ok' => true,
                'item' => [
                    'id' => $attendanceRecord->id,
                    'is_verified' => true,
                    'verified_by' => $attendanceRecord->verified_by,
                    'verified_at' => $attendanceRecord->verified_at?->toISOString(),
                ],
            ]);
        }

        $attendanceRecord->is_verified = true;
        $attendanceRecord->verified_by = $request->user()->id;
        $attendanceRecord->verified_at = now();
        $attendanceRecord->save();

        return response()->json([
            'ok' => true,
            'item' => [
                'id' => $attendanceRecord->id,
                'is_verified' => true,
                'verified_by' => $attendanceRecord->verified_by,
                'verified_at' => $attendanceRecord->verified_at?->toISOString(),
            ],
        ]);
    }
}
