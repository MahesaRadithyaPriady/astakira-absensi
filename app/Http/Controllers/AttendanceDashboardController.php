<?php

namespace App\Http\Controllers;

use App\Models\AttendanceRecord;
use App\Models\AttendanceSetting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AttendanceDashboardController extends Controller
{
    private function secondsToTime(?float $seconds): ?string
    {
        if ($seconds === null) return null;
        $seconds = (int) round($seconds);
        $seconds = max(0, min(86399, $seconds));

        $h = intdiv($seconds, 3600);
        $m = intdiv($seconds % 3600, 60);

        return str_pad((string) $h, 2, '0', STR_PAD_LEFT).':'.str_pad((string) $m, 2, '0', STR_PAD_LEFT);
    }

    public function stats(Request $request)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        $settings = AttendanceSetting::query()->orderBy('id')->first();
        $tz = (string) ($settings?->timezone ?: config('attendance.timezone', 'Asia/Jakarta'));

        $driver = DB::connection()->getDriverName();

        $from = $request->query('from');
        $to = $request->query('to');

        $today = now($tz)->toDateString();
        $sevenDaysAgo = now($tz)->copy()->subDays(6)->toDateString();

        $fromStr = is_string($from) && $from ? $from : $sevenDaysAgo;
        $toStr = is_string($to) && $to ? $to : $today;

        try {
            $fromDate = Carbon::parse($fromStr, $tz)->startOfDay();
            $toDate = Carbon::parse($toStr, $tz)->endOfDay();
        } catch (\Throwable) {
            return response()->json([
                'ok' => false,
                'message' => 'Format tanggal tidak valid. Gunakan YYYY-MM-DD.',
            ], 422);
        }

        if ($fromDate->gt($toDate)) {
            return response()->json([
                'ok' => false,
                'message' => 'Tanggal from tidak boleh lebih besar dari to.',
            ], 422);
        }

        $employeeCount = User::query()->where('role', 'pekerja')->count();

        $events = ['kedatangan', 'istirahat', 'pulang'];

        $countsRows = AttendanceRecord::query()
            ->selectRaw('DATE(scanned_at) as day, event_type, COUNT(*) as total, SUM(CASE WHEN is_verified = 1 THEN 1 ELSE 0 END) as verified')
            ->whereBetween('scanned_at', [$fromDate->copy()->timezone(config('app.timezone'))->toDateTimeString(), $toDate->copy()->timezone(config('app.timezone'))->toDateTimeString()])
            ->groupBy(DB::raw('DATE(scanned_at)'), 'event_type')
            ->orderBy(DB::raw('DATE(scanned_at)'))
            ->get();

        $timeBetween = [$fromDate->copy()->timezone(config('app.timezone'))->toDateTimeString(), $toDate->copy()->timezone(config('app.timezone'))->toDateTimeString()];

        $secExpr = $driver === 'sqlite'
            ? "(CAST(strftime('%H', scanned_at) AS INTEGER) * 3600 + CAST(strftime('%M', scanned_at) AS INTEGER) * 60 + CAST(strftime('%S', scanned_at) AS INTEGER))"
            : 'TIME_TO_SEC(TIME(scanned_at))';

        $timeRows = AttendanceRecord::query()
            ->selectRaw("DATE(scanned_at) as day, event_type, MIN({$secExpr}) as min_sec, AVG({$secExpr}) as avg_sec, MAX({$secExpr}) as max_sec")
            ->whereBetween('scanned_at', $timeBetween)
            ->groupBy(DB::raw('DATE(scanned_at)'), 'event_type')
            ->orderBy(DB::raw('DATE(scanned_at)'))
            ->get();

        $daysMap = [];

        $cursor = $fromDate->copy()->startOfDay();
        while ($cursor->lte($toDate)) {
            $dayKey = $cursor->toDateString();
            $daysMap[$dayKey] = [
                'date' => $dayKey,
                'counts' => [],
                'times' => [],
            ];
            $cursor->addDay();
        }

        foreach ($countsRows as $r) {
            $day = (string) $r->day;
            $type = (string) ($r->event_type ?? '');
            if (! $day) continue;

            if (! isset($daysMap[$day])) {
                $daysMap[$day] = [
                    'date' => $day,
                    'counts' => [],
                    'times' => [],
                ];
            }

            $daysMap[$day]['counts'][$type] = [
                'total' => (int) ($r->total ?? 0),
                'verified' => (int) ($r->verified ?? 0),
            ];
        }

        foreach ($timeRows as $r) {
            $day = (string) $r->day;
            $type = (string) ($r->event_type ?? '');
            if (! $day) continue;

            if (! isset($daysMap[$day])) {
                $daysMap[$day] = [
                    'date' => $day,
                    'counts' => [],
                    'times' => [],
                ];
            }

            $daysMap[$day]['times'][$type] = [
                'min' => $this->secondsToTime($r->min_sec),
                'avg' => $this->secondsToTime($r->avg_sec),
                'max' => $this->secondsToTime($r->max_sec),
            ];
        }

        $days = array_values($daysMap);
        usort($days, fn ($a, $b) => strcmp((string) $a['date'], (string) $b['date']));

        $summary = [
            'today' => $today,
            'seven_days_ago' => $sevenDaysAgo,
            'events' => $events,
        ];

        return response()->json([
            'ok' => true,
            'timezone' => $tz,
            'range' => [
                'from' => $fromDate->toDateString(),
                'to' => $toDate->toDateString(),
            ],
            'employees' => [
                'total' => $employeeCount,
            ],
            'summary' => $summary,
            'days' => $days,
        ]);
    }
}
