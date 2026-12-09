import Constants from 'expo-constants';
import { Platform } from 'react-native';

/*
|==============================================================================
| CONEXIÓN CENTRALIZADA CON LA API DE LARAVEL SANCTUM (backend-laravel)
|==============================================================================
|
| DETECCIÓN AUTOMÁTICA DE IP (Windows / Linux / macOS) + EXPO GO:
| 1. Si defines `EXPO_PUBLIC_API_URL` en `app-expo/.env`, se usa esa URL exacta.
| 2. En navegador Web (`Platform.OS === 'web'`), usa `http://localhost:8000/api`.
| 3. En celular físico con Expo Go, detecta AUTOMÁTICAMENTE la IP Wi-Fi de tu
|    computadora desde `Constants.expoConfig?.hostUri` (la misma IP con la que
|    escaneaste el QR con `npm run lan`). Así funciona aunque cambies de red
|    Wi-Fi sin tener que editar este archivo cada vez.
| 4. Como respaldo si `hostUri` no estuviera disponible, usa `localhost`
|    (útil en web o emulador). En un celular físico, define
|    `EXPO_PUBLIC_API_URL` si la detección automática no es posible.
|
| Recuerda levantar Laravel aceptando conexiones de tu red local:
|   php artisan serve --host=0.0.0.0 --port=8000
|
| En Windows, permite PHP (8000) y Node (8081) en el Firewall.
|
*/

const FALLBACK_HOST = 'localhost';
const SERVER_PORT = '8000';

function resolveDefaultApiUrl(): string {
  if (Platform.OS === 'web') {
    return `http://localhost:${SERVER_PORT}/api`;
  }

  // En Expo Go, `hostUri` suele ser algo como "192.168.1.50:8081".
  const expoHost = Constants.expoConfig?.hostUri?.split(':')[0];
  const host = expoHost && expoHost.trim().length > 0 ? expoHost.trim() : FALLBACK_HOST;

  return `http://${host}:${SERVER_PORT}/api`;
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? resolveDefaultApiUrl()).replace(
  /\/+$/,
  ''
);

// ============================================================================
// Tipos TypeScript que coinciden exactamente con `StudentCredentialResource.php`
// en `backend-laravel/app/Http/Resources/StudentCredentialResource.php`
// ============================================================================

export interface StudentInfo {
  id: number;
  student_number: string;
  first_name: string;
  paternal_last_name: string;
  maternal_last_name: string | null;
  full_name: string;
  initials: string;
  institutional_email: string;
  semester: number;
  admission_year: number | null;
  status: 'active' | 'inactive' | string;
  photo_url: string | null;
}

export interface CareerInfo {
  id: number;
  name: string;
  code: string;
}

export interface DigitalCredentialInfo {
  id: number;
  credential_number: string;
  issued_at: string | null;
  issued_at_iso: string | null;
  expires_at: string | null;
  expires_at_iso: string | null;
  status: 'active' | 'inactive' | string;
  verification_status: 'valid' | 'expired' | 'inactive';
  verification_label: string;
  verification_url: string;
  qr_svg_data_uri: string;
}

export interface StudentProfileData {
  student: StudentInfo;
  career: CareerInfo | null;
  credential: DigitalCredentialInfo | null;
}

export interface LoginResponse {
  message: string;
  token: string;
  data: StudentProfileData;
}

/**
 * Error personalizado para distinguir cuando el token expiró o la cuenta fue desactivada
 * (códigos HTTP 401 / 403) y así cerrar sesión automáticamente en la app.
 */
export class ApiAuthError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiAuthError';
    this.status = status;
  }
}

/**
 * Extrae el mensaje de error más claro devuelto por Laravel (422, 429, 403, 401, etc.).
 */
function extractErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object') {
    const payload = data as {
      message?: string;
      errors?: Record<string, string[]>;
    };

    if (payload.errors) {
      const firstFieldErrors = Object.values(payload.errors).find(
        (messages) => Array.isArray(messages) && messages.length > 0
      );
      if (firstFieldErrors && firstFieldErrors[0]) {
        return firstFieldErrors[0];
      }
    }

    if (typeof payload.message === 'string' && payload.message.trim().length > 0) {
      return payload.message;
    }
  }

  return fallback;
}

/**
 * CONEXIÓN: POST /api/login (`StudentAuthController@login`)
 * Autentica al estudiante y devuelve el token Sanctum + datos iniciales.
 */
export async function loginRequest(email: string, password: string): Promise<LoginResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email: email.trim(),
        password,
        device_name: `expo-${Platform.OS}`,
      }),
    });
  } catch {
    throw new Error(
      `No se pudo conectar con el servidor (${API_URL}). Verifica que Laravel esté activo y que el puerto 8000 esté permitido en el firewall (UFW en Linux o Firewall de Windows).`
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(extractErrorMessage(data, 'Error al iniciar sesión.'));
  }

  return data as LoginResponse;
}

/**
 * CONEXIÓN: GET /api/credential (`StudentCredentialController@show`)
 * Envía el token Bearer de Sanctum y obtiene únicamente la credencial y QR del alumno autenticado.
 */
export async function getMyCredentialRequest(token: string): Promise<StudentProfileData> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}/credential`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new Error(
      `No se pudo conectar con el servidor (${API_URL}). Revisa tu conexión de red.`
    );
  }

  const payload = await response.json().catch(() => null);

  if (response.status === 401 || response.status === 403) {
    throw new ApiAuthError(
      extractErrorMessage(payload, 'Tu sesión expiró o tu cuenta ya no está activa.'),
      response.status
    );
  }

  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, 'No se pudo cargar tu credencial digital.'));
  }

  // Laravel JsonResource envuelve el objeto en `{ data: { ... } }`.
  return (payload?.data ?? payload) as StudentProfileData;
}

/**
 * CONEXIÓN: POST /api/logout (`StudentAuthController@logout`)
 * Revoca el token actual en el servidor Laravel Sanctum.
 */
export async function logoutRequest(token: string): Promise<void> {
  try {
    await fetch(`${API_URL}/logout`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Aunque no haya red, la app eliminará igualmente el token local en `storage.ts`.
  }
}
