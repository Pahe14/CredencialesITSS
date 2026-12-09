<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StudentCredentialResource;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/*
|--------------------------------------------------------------------------
| Controlador de Autenticación API para Estudiantes (Laravel Sanctum 4)
|--------------------------------------------------------------------------
|
| CONEXIÓN CON LA APP EXPO:
| - POST /api/login  -> llamado desde `loginRequest()` en `app-expo/src/services/api.ts`
| - GET  /api/me     -> devuelve el perfil del alumno autenticado
| - POST /api/logout -> llamado desde `logoutRequest()` al cerrar sesión en Expo
|
| MEJORAS DE SEGURIDAD APLICADAS:
| 1. Autentica exclusivamente contra la tabla `students` (no mezcla con `users` admin).
| 2. Verifica estado activo (`status === 'active'`) antes de emitir token.
| 3. Usa mensaje genérico en fallo de credenciales para evitar enumeración de correos.
| 4. Limpia tokens anteriores del mismo dispositivo para evitar acumulación infinita.
| 5. Limita el token a la habilidad específica `['student:credential']`.
|
*/

class StudentAuthController extends Controller
{
    /**
     * Inicia sesión para un estudiante y devuelve un token Bearer de Sanctum.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ], [
            'email.required' => 'Ingresa tu correo institucional.',
            'email.email' => 'El correo institucional no tiene un formato válido.',
            'password.required' => 'Ingresa tu contraseña.',
        ]);

        // Normalizamos el correo a minúsculas para búsqueda insensible a mayúsculas.
        $normalizedEmail = mb_strtolower(trim($validated['email']));

        $student = Student::query()
            ->with(['career', 'credential'])
            ->whereRaw('LOWER(institutional_email) = ?', [$normalizedEmail])
            ->first();

        // Mensaje genérico para no revelar si el correo existe o no en la base de datos.
        if (! $student || ! Hash::check($validated['password'], $student->password)) {
            throw ValidationException::withMessages([
                'email' => ['Las credenciales son incorrectas.'],
            ]);
        }

        // Bloquear acceso si el alumno está inactivo en el panel administrativo.
        if ($student->status !== 'active') {
            return response()->json([
                'message' => 'Tu cuenta estudiantil se encuentra inactiva. Acude a Servicios Escolares.',
            ], 403);
        }

        $deviceName = trim((string) ($validated['device_name'] ?? 'expo-mobile')) ?: 'expo-mobile';

        // Revocamos tokens anteriores de este mismo dispositivo para mantener limpia la tabla.
        $student->tokens()->where('name', $deviceName)->delete();

        // Emitimos token Sanctum con alcance restringido solo a consulta de credencial estudiantil.
        $token = $student->createToken($deviceName, ['student:credential'])->plainTextToken;

        return response()->json([
            'message' => 'Inicio de sesión exitoso.',
            'token' => $token,
            'data' => new StudentCredentialResource($student),
        ]);
    }

    /**
     * Devuelve los datos actualizados del estudiante autenticado.
     */
    public function me(Request $request): StudentCredentialResource
    {
        /** @var Student $student */
        $student = $request->user();
        $student->load(['career', 'credential']);

        return new StudentCredentialResource($student);
    }

    /**
     * Cierra la sesión actual revocando únicamente el token del dispositivo que lo solicita.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Sesión cerrada correctamente.',
        ]);
    }
}
