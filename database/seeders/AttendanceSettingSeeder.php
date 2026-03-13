<?php

namespace Database\Seeders;

use App\Models\AttendanceSetting;
use Illuminate\Database\Seeder;

class AttendanceSettingSeeder extends Seeder
{
    public function run(): void
    {
        AttendanceSetting::query()->updateOrCreate(
            ['id' => 1],
            [
                'timezone' => 'Asia/Jakarta',
                'qr_windows' => [
                    'kedatangan' => [
                        'start' => '08:00',
                        'end' => '08:10',
                    ],
                    'istirahat' => [
                        'start' => '11:00',
                        'end' => '13:00',
                    ],
                    'pulang' => [
                        'start' => '17:00',
                        'end' => '18:00',
                    ],
                ],
            ]
        );
    }
}
