<?php

namespace App\Http\Controllers;

use App\Models\AttendanceRecord;
use App\Models\AttendanceSetting;
use App\Models\AttendanceQrCode;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AttendanceQrController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', 'in:aktif,expired,all'],
        ]);

        $status = $request->string('status')->toString() ?: 'all';

        $query = AttendanceQrCode::query()->orderByDesc('id');

        if ($status === 'aktif') {
            $query->where('expires_at', '>', now());
        } elseif ($status === 'expired') {
            $query->where('expires_at', '<=', now());
        }

        $items = $query->limit(100)->get();

        return response()->json([
            'ok' => true,
            'items' => $items->map(fn (AttendanceQrCode $qr) => [
                'id' => $qr->id,
                'code' => $qr->code,
                'event_type' => $qr->event_type,
                'expires_at' => optional($qr->expires_at)->toISOString(),
                'is_active' => $qr->isActive(),
                'created_at' => optional($qr->created_at)->toISOString(),
            ]),
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'expires_in_minutes' => ['required', 'integer', 'min:1', 'max:1440'],
            'password' => ['required', 'string'],
        ]);

        $user = $request->user();
        if (! $user) {
            return response()->json([
                'ok' => false,
                'message' => 'Unauthorized.',
            ], 401);
        }

        $password = (string) $request->input('password', '');
        if (! Hash::check($password, (string) $user->password)) {
            return response()->json([
                'ok' => false,
                'message' => 'Password salah.',
            ], 422);
        }

        $settings = AttendanceSetting::query()->orderBy('id')->first();
        $tz = (string) ($settings?->timezone ?: config('attendance.timezone', 'Asia/Jakarta'));
        $now = now($tz);
        $today = $now->toDateString();

        $eventType = null;
        $windows = (array) ($settings?->qr_windows ?: config('attendance.qr_windows', []));
        foreach ($windows as $type => $window) {
            $start = isset($window['start']) ? (string) $window['start'] : '';
            $end = isset($window['end']) ? (string) $window['end'] : '';
            if (! $start || ! $end) continue;

            $startAt = Carbon::parse($today.' '.$start.':00', $tz);
            $endAt = Carbon::parse($today.' '.$end.':00', $tz);

            if ($now->between($startAt, $endAt)) {
                $eventType = (string) $type;
                break;
            }
        }

        if (! $eventType) {
            $pairs = [];
            $labels = [
                'kedatangan' => 'Kedatangan',
                'istirahat' => 'Istirahat',
                'pulang' => 'Pulang',
            ];

            foreach ($windows as $type => $window) {
                $start = isset($window['start']) ? (string) $window['start'] : '';
                $end = isset($window['end']) ? (string) $window['end'] : '';
                if (! $start || ! $end) continue;
                $label = $labels[(string) $type] ?? ucfirst((string) $type);
                $pairs[] = $label.' '.$start.'-'.$end;
            }

            $dynamicMessage = $pairs
                ? ('QR hanya bisa dibuat pada jam: '.implode(', ', $pairs).' (WIB).')
                : null;

            return response()->json([
                'ok' => false,
                'message' => $dynamicMessage ?: (string) config('attendance.generate_denied_message', 'QR tidak bisa dibuat di luar jam yang ditentukan.'),
            ], 403);
        }

        if (! class_exists('SimpleSoftwareIO\\QrCode\\Facades\\QrCode')) {
            return response()->json([
                'ok' => false,
                'message' => 'Package QR belum terinstall. Jalankan: composer require simplesoftwareio/simple-qrcode',
            ], 500);
        }

        $minutes = (int) $request->input('expires_in_minutes');
        $expiresAt = $now->copy()->addMinutes($minutes);

        $code = 'ASTKM-'.strtoupper(Str::random(10));

        $appUrl = rtrim((string) config('app.url'), '/');
        $qrUrl = $appUrl.'/qr-absensi/'.$code.'?event='.$eventType;

        $svg = (string) \SimpleSoftwareIO\QrCode\Facades\QrCode::format('svg')
            ->size(260)
            ->margin(1)
            ->generate($qrUrl);

        $qr = AttendanceQrCode::create([
            'code' => $code,
            'event_type' => $eventType,
            'qr_svg' => $svg,
            'expires_at' => $expiresAt,
            'created_by' => $request->user()->id,
        ]);

        return response()->json([
            'ok' => true,
            'item' => [
                'id' => $qr->id,
                'code' => $qr->code,
                'event_type' => $qr->event_type,
                'expires_at' => $qr->expires_at?->toISOString(),
                'is_active' => $qr->isActive(),
            ],
            'qr_svg' => (string) $qr->qr_svg,
            'qr_url' => $qrUrl,
            'event' => $eventType,
        ], 201);
    }

    public function qrAbsensiRedirect(Request $request, string $code)
    {
        $event = $request->query('event');
        $event = is_string($event) ? $event : '';

        if (! auth()->check()) {
            return redirect('/login?code='.urlencode($code).'&event='.urlencode($event));
        }

        return redirect('/dashboard/absensi?code='.urlencode($code).'&event='.urlencode($event));
    }

    public function show(Request $request, AttendanceQrCode $attendanceQrCode)
    {
        if (! $attendanceQrCode->isActive()) {
            return response()->json([
                'ok' => false,
                'message' => 'QR sudah expired / tidak aktif.',
            ], 403);
        }

        return response()->json([
            'ok' => true,
            'item' => [
                'id' => $attendanceQrCode->id,
                'code' => $attendanceQrCode->code,
                'event_type' => $attendanceQrCode->event_type,
                'expires_at' => $attendanceQrCode->expires_at?->toISOString(),
                'is_active' => $attendanceQrCode->isActive(),
            ],
            'qr_svg' => (string) $attendanceQrCode->qr_svg,
        ]);
    }

    public function update(Request $request, AttendanceQrCode $attendanceQrCode)
    {
        $request->validate([
            'expires_at' => ['required', 'date'],
        ]);

        $expiresAt = Carbon::parse($request->input('expires_at'));

        $attendanceQrCode->expires_at = $expiresAt;
        $attendanceQrCode->save();

        return response()->json([
            'ok' => true,
            'item' => [
                'id' => $attendanceQrCode->id,
                'code' => $attendanceQrCode->code,
                'expires_at' => $attendanceQrCode->expires_at?->toISOString(),
                'is_active' => $attendanceQrCode->isActive(),
            ],
        ]);
    }

    public function destroy(Request $request, AttendanceQrCode $attendanceQrCode)
    {
        $attendanceQrCode->delete();

        return response()->json([
            'ok' => true,
        ]);
    }

    public function scan(Request $request)
    {
        $request->validate([
            'code' => ['required', 'string'],
            'event' => ['nullable', 'string'],
        ]);

        $code = trim((string) $request->input('code'));
        $eventParam = $request->input('event');
        $eventParam = is_string($eventParam) ? trim($eventParam) : null;

        $qr = AttendanceQrCode::query()
            ->where('code', $code)
            ->orderByDesc('id')
            ->first();

        if (! $qr) {
            return response()->json([
                'ok' => false,
                'message' => 'QR tidak ditemukan.',
            ], 404);
        }

        if (! $qr->isActive()) {
            return response()->json([
                'ok' => false,
                'message' => 'QR sudah expired / tidak aktif.',
            ], 403);
        }

        $already = AttendanceRecord::query()
            ->where('user_id', $request->user()->id)
            ->where('attendance_qr_code_id', $qr->id)
            ->exists();

        if ($already) {
            return response()->json([
                'ok' => false,
                'message' => 'Kamu sudah melakukan absensi untuk QR ini.',
            ], 409);
        }

        $record = AttendanceRecord::create([
            'user_id' => $request->user()->id,
            'attendance_qr_code_id' => $qr->id,
            'event_type' => $qr->event_type,
            'event_param' => $eventParam,
            'scanned_at' => now(),
            'is_verified' => false,
            'attendance_status' => 'hadir',
            'source' => 'qr',
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'Absensi tersimpan dan menunggu verifikasi admin.',
            'item' => [
                'id' => $qr->id,
                'code' => $qr->code,
                'event_type' => $qr->event_type,
                'expires_at' => $qr->expires_at?->toISOString(),
            ],
            'attendance' => [
                'id' => $record->id,
                'is_verified' => (bool) $record->is_verified,
                'scanned_at' => $record->scanned_at?->toISOString(),
            ],
        ]);
    }
}
