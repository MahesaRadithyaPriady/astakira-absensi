<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AttendanceSetting extends Model
{
    protected $fillable = [
        'timezone',
        'qr_windows',
    ];

    protected $casts = [
        'qr_windows' => 'array',
    ];
}
