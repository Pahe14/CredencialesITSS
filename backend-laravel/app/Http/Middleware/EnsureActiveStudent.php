<?php

namespace App\Http\Middleware;

use App\Models\Student;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/*
|--------------------------------------------------------------------------
| Middleware de Seguridad: Verificación de Estudiante Activo
|--------------------------------------------------------------------------
|
| MEJORA DE SEGURIDAD (Aislamiento y Revocación en Tiempo Real):
| Este middleware se ejecuta en todas las rutas protegidas de /api/* para:
| 1. Garantizar que el token pertenezca estrictamente a un modelo Student
|    y nunca a un usuario administrador (App\Models\User) de Filament.
| 2. Comprobar que el alumno siga con status === 'active'. Si un administrador
|    dio de baja al estudiante en Filament después de que inició sesión en su
|    celular, aquí se revocan todos sus tokens inmediatamente y se bloquea el acceso.
|
*/

class EnsureActiveStudent
{
    public function handle(Request $request, Closure $next): Response
    {
        $authenticated = $request->user();

        // Bloquear si el token no corresponde a un estudiante real.
        if (! $authenticated instanceof Student) {
            return response()->json([
                'message' => 'Acceso denegado. Esta ruta es exclusiva para estudiantes.',
            ], 403);
        }

        // Si el estudiante fue desactivado desde Filament, revocar sus tokens y rechazar.
        if ($authenticated->status !== 'active') {
            $authenticated->tokens()->delete();

            return response()->json([
                'message' => 'Tu cuenta estudiantil se encuentra inactiva. Acude a Servicios Escolares.',
            ], 403);
        }

        return $next($request);
    }
}
