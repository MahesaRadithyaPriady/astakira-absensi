<?php

namespace Database\Seeders;

use App\Models\AttendanceQrCode;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class AttendanceQrCodeSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->where('email', 'admin@example.com')->first();
        if (! $admin) {
            return;
        }

        $tz = (string) config('attendance.timezone', 'Asia/Jakarta');
        $now = now($tz);
        $appUrl = rtrim((string) config('app.url'), '/');

        $types = ['kedatangan', 'istirahat', 'pulang'];

        foreach ($types as $type) {
            $code = 'ASTKM-'.strtoupper(Str::random(10));
            $url = $appUrl.'/qr-absensi/'.$code.'?event='.$type;

            $svg = null;
            if (class_exists('SimpleSoftwareIO\\QrCode\\Facades\\QrCode')) {
                $svg = (string) \SimpleSoftwareIO\QrCode\Facades\QrCode::format('svg')
                    ->size(260)
                    ->margin(1)
                    ->generate($url);
            }

            AttendanceQrCode::query()->updateOrCreate(
                ['code' => $code],
                [
                    'event_type' => $type,
                    'qr_svg' => $svg,
                    'expires_at' => Carbon::instance($now)->addMinutes(30),
                    'created_by' => $admin->id,
                ]
            );
        }
    }
}
