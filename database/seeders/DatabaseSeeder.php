<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        User::query()->updateOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'Admin',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'is_verified' => true,
                'status' => 'aktif',
            ]
        );

        User::query()->updateOrCreate(
            ['email' => 'pekerja@example.com'],
            [
                'name' => 'Pekerja',
                'password' => Hash::make('password'),
                'role' => 'pekerja',
                'is_verified' => true,
                'status' => 'aktif',
            ]
        );

        $this->call([
            AttendanceSettingSeeder::class,
            AttendanceQrCodeSeeder::class,
        ]);
    }
}
