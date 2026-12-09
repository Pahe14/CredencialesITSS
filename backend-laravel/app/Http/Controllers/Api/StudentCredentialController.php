<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StudentCredentialResource;
use App\Models\Student;
use Illuminate\Http\Request;

/*
|--------------------------------------------------------------------------
| Controlador API de Credencial Digital del Estudiante
|--------------------------------------------------------------------------
|
| CONEXIÓN CON LA APP EXPO:
| - GET /api/credential -> llamado desde `getMyCredentialRequest()` en
|   `app-expo/src/services/api.ts` para renderizar la tarjeta digital y el QR.
|
| MEJORA DE SEGURIDAD (Corrección de IDOR):
| A diferencia del prototipo anterior (`PostController`) que permitía listar
| las credenciales de todos los alumnos o pedir cualquiera por ID, este
| controlador SIEMPRE resuelve al dueño del token (`$request->user()`), por lo
| que es imposible que un estudiante vea los datos o el QR de otro compañero.
|
*/

class StudentCredentialController extends Controller
{
    /**
     * Devuelve únicamente la credencial digital del estudiante autenticado.
     */
    public function show(Request $request): StudentCredentialResource
    {
        /** @var Student $student */
        $student = $request->user();
        $student->load(['career', 'credential']);

        return new StudentCredentialResource($student);
    }
}
