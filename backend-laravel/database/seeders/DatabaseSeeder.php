<?php

namespace Database\Seeders;

use App\Models\Career;
use App\Models\Credential;
use App\Models\Event;
use App\Models\Student;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/*
|--------------------------------------------------------------------------
| Seeder Inicial de Datos de Prueba — Credenciales ITSS
|--------------------------------------------------------------------------
|
| Carga datos listos para probar tanto el Panel Administrativo Filament (/admin)
| como la App Móvil Expo (POST /api/login -> GET /api/credential):
|
| - Administrador Filament:
|     Correo:     admin@itss.edu.mx
|     Contraseña: Admin1234!
|
| - Estudiante App Móvil (Expo):
|     Correo:     alumno@itss.edu.mx
|     Contraseña: Password123!
|     Matrícula:  22E20001
|
*/

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Usuario administrador para acceder al panel Filament (/admin).
        User::query()->updateOrCreate(
            ['email' => 'admin@itss.edu.mx'],
            [
                'name' => 'Administrador ITSS',
                'password' => 'Admin1234!',
                'role' => 'administrator',
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        // 2. Carreras de ejemplo del Instituto Tecnológico Superior de la Región Sierra.
        $informatica = Career::query()->updateOrCreate(
            ['code' => 'IINF'],
            [
                'name' => 'Ingeniería Informática',
                'is_active' => true,
            ]
        );

        Career::query()->updateOrCreate(
            ['code' => 'IIND'],
            [
                'name' => 'Ingeniería Industrial',
                'is_active' => true,
            ]
        );

        Career::query()->updateOrCreate(
            ['code' => 'IAGR'],
            [
                'name' => 'Ingeniería en Agronomía',
                'is_active' => true,
            ]
        );

        // 3. Estudiante activo de prueba para iniciar sesión desde la app Expo.
        $student = Student::query()->updateOrCreate(
            ['student_number' => '22E20001'],
            [
                'career_id' => $informatica->id,
                'first_name' => 'Juan Carlos',
                'paternal_last_name' => 'Pérez',
                'maternal_last_name' => 'López',
                'institutional_email' => 'alumno@itss.edu.mx',
                'password' => 'Password123!',
                'semester' => 5,
                'admission_year' => 2022,
                'status' => 'active',
            ]
        );

        // 4. Credencial digital vigente con token QR autogenerado para el estudiante.
        Credential::query()->updateOrCreate(
            ['student_id' => $student->id],
            [
                'credential_number' => 'ITSS-2026-0001',
                'qr_token' => $student->credential?->qr_token ?: (string) Str::uuid(),
                'issued_at' => now()->toDateString(),
                'expires_at' => now()->addYear()->toDateString(),
                'status' => 'active',
            ]
        );

        // 5. Evento institucional programado para probar el pase de lista en Filament.
        Event::query()->updateOrCreate(
            ['name' => 'Congreso Tecnológico ITSS'],
            [
                'description' => 'Evento institucional de prueba para verificación de credenciales y registro de asistencia.',
                'location' => 'Auditorio Principal ITSS',
                'event_date' => now()->addDays(15)->toDateString(),
                'start_time' => '09:00:00',
                'end_time' => '18:00:00',
                'status' => 'scheduled',
                'all_careers' => true,
                'all_semesters' => true,
            ]
        );
    }
}
