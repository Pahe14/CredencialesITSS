<?php

use App\Http\Controllers\Api\StudentAuthController;
use App\Http\Controllers\Api\StudentCredentialController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Rutas de la API REST — Credenciales Digitales ITSS
|--------------------------------------------------------------------------
|
| Todas estas rutas se exponen automáticamente con el prefijo `/api`
| (configurado en `bootstrap/app.php`).
|
| DECISIÓN DE SEGURIDAD (Sin registro público):
| Se eliminó intencionalmente la ruta pública `POST /api/register` que tenía
| el prototipo anterior. En una credencial institucional, los estudiantes solo
| deben darse de alta y activarse desde el panel administrativo Filament (/admin).
|
*/

// Inicio de sesión de estudiantes protegido contra fuerza bruta (máx. 5 intentos/min).
Route::post('/login', [StudentAuthController::class, 'login'])
    ->middleware('throttle:student-login')
    ->name('api.student.login');

// Rutas privadas que exigen (en este orden exacto):
// 1. Token válido de Sanctum (`auth:sanctum`)
// 2. Cuenta de Student existente y en estado activo (`active.student`, antes de revisar abilities)
// 3. Habilidad específica de estudiante (`ability:student:credential`)
// 4. Límite de peticiones por minuto (`throttle:api`)
Route::middleware([
    'auth:sanctum',
    'active.student',
    'ability:student:credential',
    'throttle:api',
])->group(function (): void {
    // Perfil del estudiante autenticado.
    Route::get('/me', [StudentAuthController::class, 'me'])
        ->name('api.student.me');

    // Credencial digital y código QR exclusivamente del alumno autenticado.
    Route::get('/credential', [StudentCredentialController::class, 'show'])
        ->name('api.student.credential');

    // Cierre de sesión (revoca únicamente el token actual del dispositivo).
    Route::post('/logout', [StudentAuthController::class, 'logout'])
        ->name('api.student.logout');
});
