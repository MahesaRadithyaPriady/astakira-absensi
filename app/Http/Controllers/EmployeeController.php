<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class EmployeeController extends Controller
{
    public function index(Request $request)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        $items = User::query()
            ->where('role', 'pekerja')
            ->orderByDesc('id')
            ->limit(500)
            ->get();

        return response()->json([
            'ok' => true,
            'items' => $items->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $u->role,
                'status' => $u->status,
                'is_verified' => (bool) $u->is_verified,
                'created_at' => $u->created_at?->toISOString(),
            ]),
        ]);
    }

    public function store(Request $request)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['nullable', 'string', 'min:6'],
            'status' => ['nullable', Rule::in(['aktif', 'nonaktif'])],
            'is_verified' => ['nullable', 'boolean'],
        ]);

        $plainPassword = (string) ($data['password'] ?? '');
        if ($plainPassword === '') {
            $plainPassword = Str::random(10);
        }

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($plainPassword),
            'role' => 'pekerja',
            'status' => $data['status'] ?? 'aktif',
            'is_verified' => (bool) ($data['is_verified'] ?? false),
        ]);

        return response()->json([
            'ok' => true,
            'item' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status,
                'is_verified' => (bool) $user->is_verified,
                'created_at' => $user->created_at?->toISOString(),
            ],
            'generated_password' => $request->filled('password') ? null : $plainPassword,
        ]);
    }

    public function update(Request $request, User $user)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        if ($user->role !== 'pekerja') {
            return response()->json([
                'ok' => false,
                'message' => 'Hanya bisa mengubah data pegawai.',
            ], 422);
        }

        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:6'],
            'status' => ['nullable', Rule::in(['aktif', 'nonaktif'])],
            'is_verified' => ['nullable', 'boolean'],
        ]);

        if (array_key_exists('name', $data)) {
            $user->name = $data['name'];
        }
        if (array_key_exists('email', $data)) {
            $user->email = $data['email'];
        }
        if (array_key_exists('status', $data)) {
            $user->status = $data['status'];
        }
        if (array_key_exists('is_verified', $data)) {
            $user->is_verified = (bool) $data['is_verified'];
        }
        if (array_key_exists('password', $data) && $data['password']) {
            $user->password = Hash::make((string) $data['password']);
        }

        $user->save();

        return response()->json([
            'ok' => true,
            'item' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status,
                'is_verified' => (bool) $user->is_verified,
                'created_at' => $user->created_at?->toISOString(),
            ],
        ]);
    }

    public function destroy(Request $request, User $user)
    {
        if (($request->user()?->role ?? null) !== 'admin') {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak punya akses.',
            ], 403);
        }

        if ($request->user()?->id === $user->id) {
            return response()->json([
                'ok' => false,
                'message' => 'Tidak bisa menghapus akun sendiri.',
            ], 422);
        }

        if ($user->role !== 'pekerja') {
            return response()->json([
                'ok' => false,
                'message' => 'Hanya bisa menghapus data pegawai.',
            ], 422);
        }

        $user->delete();

        return response()->json([
            'ok' => true,
        ]);
    }
}
