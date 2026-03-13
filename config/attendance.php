<?php

return [
    'timezone' => env('ATTENDANCE_TZ', 'Asia/Jakarta'),

    'qr_windows' => [
        'kedatangan' => [
            'start' => env('ATTENDANCE_QR_KEDATANGAN_START', '08:00'),
            'end' => env('ATTENDANCE_QR_KEDATANGAN_END', '08:10'),
        ],
        'istirahat' => [
            'start' => env('ATTENDANCE_QR_ISTIRAHAT_START', '11:00'),
            'end' => env('ATTENDANCE_QR_ISTIRAHAT_END', '13:00'),
        ],
        'pulang' => [
            'start' => env('ATTENDANCE_QR_PULANG_START', '17:00'),
            'end' => env('ATTENDANCE_QR_PULANG_END', '18:00'),
        ],
    ],

    'generate_denied_message' => 'QR hanya bisa dibuat pada jam: Kedatangan 08:00-08:10, Istirahat 11:00-13:00, Pulang 17:00-18:00 (WIB).',
];
