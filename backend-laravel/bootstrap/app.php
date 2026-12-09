<?php

use App\Http\Middleware\EnsureActiveStudent;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Laravel\Sanctum\Http\Middleware\CheckAbilities;
use Laravel\Sanctum\Http\Middleware\CheckForAnyAbility;

/*
|--------------------------------------------------------------------------
| Configuración Principal de Laravel 13 (Rutas API y Middlewares de Seguridad)
|--------------------------------------------------------------------------
|
| CONEXIONES AÑADIDAS PARA UNIFICAR LA API CON LA APP EXPO:
| 1. Se registró `api: __DIR__.'/../routes/api.php'` (expone rutas bajo /api/*).
| 2. Se registraron los alias de seguridad:
|    - `abilities` / `ability`: verifican permisos específicos del token Sanctum.
|    - `active.student`: verifica que el dueño del token sea un Student activo.
| 3. Todas las excepciones en `/api/*` se devuelven siempre en formato JSON.
|
*/

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'abilities' => CheckAbilities::class,
            'ability' => CheckForAnyAbility::class,
            'active.student' => EnsureActiveStudent::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
