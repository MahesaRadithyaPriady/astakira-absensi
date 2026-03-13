<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AttendanceRecord extends Model
{
    protected $fillable = [
        'user_id',
        'attendance_qr_code_id',
        'event_type',
        'event_param',
        'scanned_at',
        'is_verified',
        'verified_by',
        'verified_at',
        'attendance_status',
        'source',
        'note',
    ];

    protected $casts = [
        'scanned_at' => 'datetime',
        'is_verified' => 'boolean',
        'verified_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function qrCode(): BelongsTo
    {
        return $this->belongsTo(AttendanceQrCode::class, 'attendance_qr_code_id');
    }

    public function verifiedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}
