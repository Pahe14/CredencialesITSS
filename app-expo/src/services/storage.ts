import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/*
|==============================================================================
| ALMACENAMIENTO SEGURO DEL TOKEN DE SANCTUM (Móvil + Web)
|==============================================================================
|
| CONEXIÓN CON AUTENTICACIÓN:
| - En Android / iOS usa `expo-secure-store` (Keystore / Keychain cifrado).
| - En Expo Web usa `localStorage` porque SecureStore no existe en navegadores.
|
| El token guardado aquí es el `plainTextToken` emitido por Laravel Sanctum
| en `POST /api/login` y enviado como `Authorization: Bearer <token>` en
| `src/services/api.ts`.
|
*/

const TOKEN_STORAGE_KEY = 'itss_sanctum_token';

export async function saveToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
  }
}

export async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  return SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
}

export async function removeToken(): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
  }
}
