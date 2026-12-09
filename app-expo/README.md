# App Expo — Credenciales ITSS

Aplicación móvil del estudiante. Consume la API de `backend-laravel` mediante Laravel Sanctum.

## Requisitos

- Node.js 20.19+ o 22 LTS.
- Expo Go SDK 58 en el celular.
- El backend Laravel corriendo en el puerto `8000`.

## Instalar dependencias

```powershell
npm install
```

## Ejecutar en Windows

```powershell
npm run lan
```

El script detecta la IP de la PC, levanta Expo en el puerto `8081` y muestra un QR para abrirlo con Expo Go.

Si la IP detectada no es la correcta:

```powershell
$env:EXPO_LAN_IP="192.168.1.50"
npm run lan
```

Cambia `192.168.1.50` por la IPv4 de tu PC (`ipconfig`).

Si `npm run lan` no inicia Expo, usa directamente:

```powershell
npx expo start --lan --go
```

## Ejecutar en Linux o macOS

```bash
npm run lan
```

Si la detección automática falla:

```bash
EXPO_LAN_IP=192.168.1.50 npm run lan
```

## Conexión con la API

La app detecta automáticamente la IP del backend a partir de la IP de Expo (`hostUri`) y usa:

```text
http://IP_DE_LA_PC:8000/api
```

Si necesitas forzar la URL, copia `.env.example` como `.env` y ajusta:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.50:8000/api
```

## Documentación completa

Consulta el [`README.md`](../README.md) de la raíz para instalar el backend, la base de datos, el panel Filament y probar el lector de QR.
