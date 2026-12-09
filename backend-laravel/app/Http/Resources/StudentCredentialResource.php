<?php

namespace App\Http\Resources;

use App\Models\Credential;
use App\Models\Student;
use Endroid\QrCode\QrCode;
use Endroid\QrCode\Writer\SvgWriter;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/*
|--------------------------------------------------------------------------
| Resource JSON: Perfil del Estudiante y su Credencial Digital ITSS
|--------------------------------------------------------------------------
|
| CONEXIÓN CON LA APP EXPO:
| Este Resource define exactamente la estructura JSON que reciben las pantallas
| de Expo (`src/services/api.ts`, `src/app/(tabs)/index.tsx` y `explore.tsx`).
|
| MEJORA DE SEGURIDAD:
| Controla explícitamente qué campos se envían al cliente móvil (jamás expone
| la contraseña ni columnas internas) y genera el código QR en SVG Data URI
| solo para el estudiante dueño del token, sin requerir cookies de Filament.
|
*/

/** @mixin Student */
class StudentCredentialResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var Student $student */
        $student = $this->resource;
        $credential = $student->credential;
        $career = $student->career;

        $initials = mb_strtoupper(
            mb_substr((string) $student->first_name, 0, 1)
            .mb_substr((string) $student->paternal_last_name, 0, 1)
        ) ?: 'IT';

        return [
            'student' => [
                'id' => $student->id,
                'student_number' => $student->student_number,
                'first_name' => $student->first_name,
                'paternal_last_name' => $student->paternal_last_name,
                'maternal_last_name' => $student->maternal_last_name,
                'full_name' => $student->fullName(),
                'initials' => $initials,
                'institutional_email' => $student->institutional_email,
                'semester' => $student->semester,
                'admission_year' => $student->admission_year,
                'status' => $student->status,
                'photo_url' => $this->resolvePhotoUrl($student->photo_path),
            ],
            'career' => $career ? [
                'id' => $career->id,
                'name' => $career->name,
                'code' => $career->code,
            ] : null,
            'credential' => $credential
                ? $this->formatCredential($student, $credential)
                : null,
        ];
    }

    /**
     * Construye la URL pública de la fotografía si existe en almacenamiento.
     */
    private function resolvePhotoUrl(?string $photoPath): ?string
    {
        if (blank($photoPath)) {
            return null;
        }

        $trimmed = trim($photoPath);

        if (str_starts_with($trimmed, 'http://') || str_starts_with($trimmed, 'https://')) {
            return $trimmed;
        }

        if (str_starts_with($trimmed, '/storage/')) {
            return url($trimmed);
        }

        $relativePath = ltrim($trimmed, '/');

        if (Storage::disk('public')->exists($relativePath)) {
            return url('/storage/'.$relativePath);
        }

        return url('/storage/'.$relativePath);
    }

    /**
     * Formatea los datos de vigencia y genera el código QR verificable en SVG.
     *
     * @return array<string, mixed>
     */
    private function formatCredential(Student $student, Credential $credential): array
    {
        $isExpired = $credential->expires_at
            ? $credential->expires_at->copy()->endOfDay()->isPast()
            : false;

        $isActive = $student->status === 'active' && $credential->status === 'active';

        if (! $isActive) {
            $verificationStatus = 'inactive';
            $verificationLabel = 'Credencial inactiva';
        } elseif ($isExpired) {
            $verificationStatus = 'expired';
            $verificationLabel = 'Credencial vencida';
        } else {
            $verificationStatus = 'valid';
            $verificationLabel = 'Credencial vigente';
        }

        // URL pública que se abre al escanear el QR (ruta definida en routes/web.php).
        $verificationUrl = route('credential.verify', [
            'credential' => $credential->qr_token,
        ]);

        // Generación segura del QR en formato SVG base64 listo para <Image /> en Expo.
        $writer = new SvgWriter;
        $qrCode = new QrCode(
            data: $verificationUrl,
            size: 260,
            margin: 10,
        );

        /*
         * COMPATIBILIDAD DEL QR:
         * Se excluye la declaración XML del SVG para que Expo pueda
         * renderizarlo como Data URI sin conflictos y para que el
         * contenido sea idéntico al QR que genera el panel web.
         */
        $qrSvg = $writer->write(
            $qrCode,
            options: [
                SvgWriter::WRITER_OPTION_EXCLUDE_XML_DECLARATION => true,
            ],
        )->getString();

        $qrSvgDataUri = 'data:image/svg+xml;base64,'.base64_encode($qrSvg);

        return [
            'id' => $credential->id,
            'credential_number' => $credential->credential_number,
            'issued_at' => $credential->issued_at?->format('d/m/Y'),
            'issued_at_iso' => $credential->issued_at?->toDateString(),
            'expires_at' => $credential->expires_at?->format('d/m/Y'),
            'expires_at_iso' => $credential->expires_at?->toDateString(),
            'status' => $credential->status,
            'verification_status' => $verificationStatus,
            'verification_label' => $verificationLabel,
            'verification_url' => $verificationUrl,
            'qr_svg_data_uri' => $qrSvgDataUri,
        ];
    }
}
