<?php

/*
|--------------------------------------------------------------------------
| Configuración de CORS para la conexión con Expo (Web y Móvil)
|--------------------------------------------------------------------------
|
| CONEXIÓN CON APP EXPO:
| Permite que la app de Expo (especialmente cuando se prueba en navegador web
| en http://localhost:8081 o desde dispositivos en la red local) pueda hacer
| peticiones a /api/* con encabezados Authorization: Bearer <token>.
|
| NOTA PARA PRODUCCIÓN:
| Cuando se despliegue en servidor real, cambia 'allowed_origins' por el
| dominio oficial del portal/app en lugar de '*'.
|
*/

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => ['*'],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
