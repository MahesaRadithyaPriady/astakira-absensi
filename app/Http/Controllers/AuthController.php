<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $email = (string) $request->input('email', '');
        $password = (string) $request->input('password', '');
        $remember = (bool) $request->boolean('remember');

        $user = User::query()
            ->where('email', $email)
            ->first();

        if (! $user || ! Hash::check($password, (string) $user->password)) {
            return response()->json([
                'ok' => false,
                'message' => 'Email atau password salah.',
            ], 422);
        }

        if ($user->status === 'nonaktif') {
            return response()->json([
                'ok' => false,
                'action' => 'inactive',
                'message' => 'Akun Anda nonaktif.',
            ], 200);
        }

        if (! $user->is_verified) {
            return response()->json([
                'ok' => false,
                'action' => 'verify_required',
                'verified' => 'no',
                'message' => 'Akun belum diverifikasi.',
            ], 200);
        }

        if ($remember) {
            Auth::guard('web')->setRememberDuration(60 * 24 * 7);
        }

        Auth::login($user, $remember);

        $response = response()->json([
            'ok' => true,
            'remember' => $remember,
            'csrf_token' => csrf_token(),
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ], 200);

        if (! $remember) {
            return $response->withCookie(Cookie::forget(Auth::getRecallerName()));
        }

        return $response;
    }

    public function me(Request $request)
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'ok' => false,
            ], 401);
        }

        if ($user->status === 'nonaktif') {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return response()->json([
                'ok' => false,
                'action' => 'inactive',
                'message' => 'Akun Anda nonaktif.',
                'csrf_token' => csrf_token(),
            ], 200);
        }

        if (! $user->is_verified) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return response()->json([
                'ok' => false,
                'action' => 'verify_required',
                'verified' => 'no',
                'message' => 'Akun belum diverifikasi.',
                'csrf_token' => csrf_token(),
            ], 200);
        }

        return response()->json([
            'ok' => true,
            'csrf_token' => csrf_token(),
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status,
                'is_verified' => (bool) $user->is_verified,
            ],
        ], 200);
    }

    public function logout(Request $request)
    {
        $user = $request->user();
        if ($user) {
            $user->setRememberToken(Str::random(60));
            $user->save();
        }

        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $recaller = Auth::getRecallerName();
        $sessionCookie = (string) config('session.cookie');
        $sessionPath = (string) config('session.path', '/');
        $sessionDomain = config('session.domain');

        $cookieResponse = function ($response) use ($recaller, $sessionCookie, $sessionPath, $sessionDomain) {
            return $response
                ->withCookie(Cookie::forget($recaller))
                ->withCookie(Cookie::forget($recaller, $sessionPath, $sessionDomain))
                ->withCookie(Cookie::forget($sessionCookie))
                ->withCookie(Cookie::forget($sessionCookie, $sessionPath, $sessionDomain));
        };

        if ($request->expectsJson()) {
            return $cookieResponse(response()->json([
                'ok' => true,
                'csrf_token' => csrf_token(),
            ], 200));
        }

        return $cookieResponse(redirect('/login'));
    }

    public function updateMe(Request $request)
    {
        $user = $request->user();
        if (! $user) {
            return response()->json([
                'ok' => false,
                'message' => 'Unauthorized.',
            ], 401);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'current_password' => ['nullable', 'string'],
            'new_password' => ['nullable', 'string', 'min:6'],
            'new_password_confirmation' => ['nullable', 'string', 'min:6'],
        ]);

        $currentPassword = (string) ($data['current_password'] ?? '');
        $newPassword = (string) ($data['new_password'] ?? '');
        $newPasswordConfirmation = (string) ($data['new_password_confirmation'] ?? '');

        $changingPassword = $newPassword !== '' || $newPasswordConfirmation !== '';
        if ($changingPassword) {
            if ($newPassword === '' || $newPasswordConfirmation === '' || $newPassword !== $newPasswordConfirmation) {
                return response()->json([
                    'ok' => false,
                    'message' => 'Konfirmasi password baru tidak cocok.',
                ], 422);
            }

            if ($currentPassword === '' || ! Hash::check($currentPassword, (string) $user->password)) {
                return response()->json([
                    'ok' => false,
                    'message' => 'Password saat ini salah.',
                ], 422);
            }

            $user->password = Hash::make($newPassword);
        }

        $user->name = (string) $data['name'];
        $user->email = (string) $data['email'];
        $user->save();

        return response()->json([
            'ok' => true,
            'csrf_token' => csrf_token(),
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status,
                'is_verified' => (bool) $user->is_verified,
            ],
        ], 200);
    }
}
