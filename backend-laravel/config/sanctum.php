<?php

use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Laravel\Sanctum\Http\Middleware\AuthenticateSession;
use Laravel\Sanctum\Sanctum;

/*
|--------------------------------------------------------------------------
| Configuración de Laravel Sanctum (API Móvil - Credenciales ITSS)
|--------------------------------------------------------------------------
|
| MEJORAS DE SEGURIDAD APLICADAS RESPECTO AL PROTOTIPO ANTERIOR:
| 1. Expiración de tokens ('expiration'): antes estaba en null (tokens eternos).
|    Ahora los tokens caducan automáticamente a los 7 días (10080 minutos) por
|    defecto, configurable desde la variable SANCTUM_EXPIRATION en el .env.
| 2. Prefijo de tokens ('token_prefix'): se agrega 'itss_' para facilitar la
|    detección automática de fugas de tokens en repositorios o logs.
|
*/

return [

    'stateful' => explode(',', env('SANCTUM_STATEFUL_DOMAINS', sprintf(
        '%s%s',
        'localhost,localhost:3000,127.0.0.1,127.0.0.1:8000,::1',
        Sanctum::currentApplicationUrlWithPort(),
    ))),

    'guard' => ['web'],

    // Tiempo de vida del token en minutos (por defecto: 10080 min = 7 días).
    'expiration' => (int) env('SANCTUM_EXPIRATION', 60 * 24 * 7),

    // Prefijo identificable para tokens emitidos por esta plataforma.
    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', 'itss_'),

    'middleware' => [
        'authenticate_session' => AuthenticateSession::class,
        'encrypt_cookies' => EncryptCookies::class,
        'validate_csrf_token' => ValidateCsrfToken::class,
    ],

];
