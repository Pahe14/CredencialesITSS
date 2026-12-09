<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/*
|--------------------------------------------------------------------------
| Modelo Student (Estudiante) - Panel Filament + Autenticación API Sanctum
|--------------------------------------------------------------------------
|
| CONEXIÓN CON LA API MÓVIL (Expo):
| Se cambió la herencia de Model a Authenticatable y se agregó HasApiTokens
| de Laravel Sanctum.
|
| ¿Por qué se hizo aquí y no en App\Models\User?
| Porque en este proyecto App\Models\User son los ADMINISTRADORES de Filament
| (/admin), mientras que los alumnos viven en la tabla `students` con su
| `institutional_email` y `password`. Así, los tokens móviles de Sanctum se
| emiten únicamente para alumnos y jamás pueden acceder a funciones de admin.
|
*/

class Student extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $fillable = [
        'career_id',
        'student_number',
        'first_name',
        'paternal_last_name',
        'maternal_last_name',
        'institutional_email',
        'password',
        'semester',
        'admission_year',
        'photo_path',
        'status',
    ];

    protected $hidden = [
        'password',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'semester' => 'integer',
            'admission_year' => 'integer',
        ];
    }

    public function career(): BelongsTo
    {
        return $this->belongsTo(Career::class);
    }

    public function credential(): HasOne
    {
        return $this->hasOne(Credential::class);
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class);
    }

    /**
     * Devuelve el nombre completo del estudiante formateado.
     */
    public function fullName(): string
    {
        return trim(implode(' ', array_filter([
            $this->first_name,
            $this->paternal_last_name,
            $this->maternal_last_name,
        ])));
    }
}
