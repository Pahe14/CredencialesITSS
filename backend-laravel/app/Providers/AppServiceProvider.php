<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        /*
        |----------------------------------------------------------------------
        | Protección contra Fuerza Bruta y Abuso de la API (Rate Limiting)
        |----------------------------------------------------------------------
        |
        | MEJORA DE SEGURIDAD:
        | - `student-login`: permite máximo 5 intentos por minuto por combinación
        |   de correo + dirección IP. Evita ataques de fuerza bruta en /api/login.
        | - `api`: permite hasta 60 peticiones por minuto por usuario autenticado
        |   o dirección IP en las rutas protegidas de la app móvil.
        |
        */
        RateLimiter::for('student-login', function (Request $request) {
            $emailKey = mb_strtolower(trim((string) $request->input('email')));

            return Limit::perMinute(5)
                ->by($emailKey.'|'.$request->ip())
                ->response(function (Request $request, array $headers) {
                    return response()->json([
                        'message' => 'Demasiados intentos de inicio de sesión. Espera un minuto antes de volver a intentarlo.',
                    ], 429, $headers);
                });
        });

        RateLimiter::for('api', function (Request $request) {
            $identifier = $request->user()?->getAuthIdentifier() ?: $request->ip();

            return Limit::perMinute(60)
                ->by((string) $identifier)
                ->response(function (Request $request, array $headers) {
                    return response()->json([
                        'message' => 'Has realizado demasiadas solicitudes. Intenta nuevamente en unos segundos.',
                    ], 429, $headers);
                });
        });
    }
}
