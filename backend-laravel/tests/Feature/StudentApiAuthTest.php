<?php

namespace Tests\Feature;

use App\Models\Career;
use App\Models\Credential;
use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudentApiAuthTest extends TestCase
{
    use RefreshDatabase;

    private function createStudentWithCredential(
        string $email = 'alumno@itss.edu.mx',
        string $studentNumber = '22E20001',
        string $credentialNumber = 'ITSS-2026-0001',
        string $status = 'active',
    ): Student {
        $career = Career::query()->firstOrCreate(
            ['code' => 'IINF'],
            ['name' => 'Ingeniería Informática', 'is_active' => true]
        );

        $student = Student::query()->create([
            'career_id' => $career->id,
            'student_number' => $studentNumber,
            'first_name' => 'Juan Carlos',
            'paternal_last_name' => 'Pérez',
            'maternal_last_name' => 'López',
            'institutional_email' => $email,
            'password' => 'Password123!',
            'semester' => 5,
            'admission_year' => 2022,
            'status' => $status,
        ]);

        Credential::query()->create([
            'student_id' => $student->id,
            'credential_number' => $credentialNumber,
            'issued_at' => now()->toDateString(),
            'expires_at' => now()->addYear()->toDateString(),
            'status' => 'active',
        ]);

        return $student->load(['career', 'credential']);
    }

    public function test_active_student_can_login_and_receive_token_and_qr(): void
    {
        $student = $this->createStudentWithCredential();

        $response = $this->postJson('/api/login', [
            'email' => 'ALUMNO@ITSS.EDU.MX',
            'password' => 'Password123!',
            'device_name' => 'expo-android',
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'message',
                'token',
                'data' => [
                    'student' => ['id', 'student_number', 'full_name', 'institutional_email', 'semester', 'status'],
                    'career' => ['id', 'name', 'code'],
                    'credential' => [
                        'credential_number',
                        'verification_status',
                        'verification_label',
                        'verification_url',
                        'qr_svg_data_uri',
                    ],
                ],
            ])
            ->assertJsonPath('data.student.student_number', $student->student_number)
            ->assertJsonPath('data.credential.verification_status', 'valid');

        $this->assertStringStartsWith(
            'data:image/svg+xml;base64,',
            (string) $response->json('data.credential.qr_svg_data_uri')
        );
        $this->assertDatabaseCount('personal_access_tokens', 1);
    }

    public function test_login_fails_with_422_on_wrong_password(): void
    {
        $this->createStudentWithCredential();

        $response = $this->postJson('/api/login', [
            'email' => 'alumno@itss.edu.mx',
            'password' => 'ContrasenaIncorrecta',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_inactive_student_cannot_login(): void
    {
        $this->createStudentWithCredential(status: 'inactive');

        $response = $this->postJson('/api/login', [
            'email' => 'alumno@itss.edu.mx',
            'password' => 'Password123!',
        ]);

        $response->assertStatus(403)
            ->assertJsonFragment([
                'message' => 'Tu cuenta estudiantil se encuentra inactiva. Acude a Servicios Escolares.',
            ]);
    }

    public function test_login_is_rate_limited_after_five_attempts(): void
    {
        $this->createStudentWithCredential();
        RateLimiter::clear('alumno@itss.edu.mx|127.0.0.1');

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', [
                'email' => 'alumno@itss.edu.mx',
                'password' => 'incorrecta',
            ])->assertStatus(422);
        }

        $this->postJson('/api/login', [
            'email' => 'alumno@itss.edu.mx',
            'password' => 'incorrecta',
        ])->assertStatus(429);
    }

    public function test_protected_routes_require_authentication(): void
    {
        $this->getJson('/api/credential')->assertStatus(401);
        $this->getJson('/api/me')->assertStatus(401);
        $this->postJson('/api/logout')->assertStatus(401);
    }

    public function test_student_only_receives_their_own_credential(): void
    {
        $studentA = $this->createStudentWithCredential(
            email: 'alumno1@itss.edu.mx',
            studentNumber: '22E20001',
            credentialNumber: 'ITSS-2026-0001',
        );
        $this->createStudentWithCredential(
            email: 'alumno2@itss.edu.mx',
            studentNumber: '22E20002',
            credentialNumber: 'ITSS-2026-0002',
        );

        $token = $studentA->createToken('expo-test', ['student:credential'])->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/credential')
            ->assertOk()
            ->assertJsonPath('data.student.student_number', '22E20001')
            ->assertJsonPath('data.credential.credential_number', 'ITSS-2026-0001');
    }

    public function test_deactivated_student_is_blocked_and_tokens_are_revoked(): void
    {
        $student = $this->createStudentWithCredential();
        $token = $student->createToken('expo-test', ['student:credential'])->plainTextToken;

        // El administrador desactiva al estudiante desde Filament después de que inició sesión.
        $student->update(['status' => 'inactive']);

        $this->withToken($token)
            ->getJson('/api/credential')
            ->assertStatus(403);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_admin_user_and_token_without_student_ability_are_rejected(): void
    {
        $admin = User::factory()->create([
            'role' => 'administrator',
            'is_active' => true,
        ]);

        // Incluso si un administrador tiene sesión activa en Filament (guard web),
        // la API de estudiantes rechaza el acceso con 403.
        $this->actingAs($admin, 'web')
            ->getJson('/api/credential')
            ->assertStatus(403);

        $student = $this->createStudentWithCredential();
        $limitedToken = $student->createToken('other-client', ['other:scope'])->plainTextToken;

        $this->withToken($limitedToken)
            ->getJson('/api/credential')
            ->assertStatus(403);
    }

    public function test_student_can_logout_and_current_token_is_deleted(): void
    {
        $student = $this->createStudentWithCredential();
        $token = $student->createToken('expo-test', ['student:credential'])->plainTextToken;

        $this->assertDatabaseCount('personal_access_tokens', 1);

        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJsonFragment(['message' => 'Sesión cerrada correctamente.']);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }
}
