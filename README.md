# Credenciales ITSS

Sistema de credencial digital con:

- **Backend Laravel 13** + panel administrativo **Filament 5**.
- **API REST con Laravel Sanctum 4** para la app móvil.
- **App Expo SDK 58** para estudiantes.
- **Base de datos SQLite** de demostración (incluida en el ZIP y creada automáticamente por el instalador).

## Estructura

```text
CredencialesITSS/
├── backend-laravel/          Laravel + Filament + API Sanctum
├── app-expo/                 App móvil Expo / React Native
├── setup-windows.ps1         Instalador para Windows
└── README.md
```

> La copia completa en ZIP incluye `.env` y `database/database.sqlite` de demostración.
> En GitHub esos archivos no se suben: el instalador crea el `.env`, genera la `APP_KEY` y siembra la base de datos si no existe.
> No publiques el `.env` ni la base de datos, y no los uses tal cual en producción.

## Requisitos

### Windows

- **PHP 8.3 o superior** con las extensiones `pdo_sqlite`, `sqlite3`, `mbstring`, `openssl`, `fileinfo`, `zip` y `curl`.
- **Composer 2**.
- **Node.js 20 o 22 LTS**.
- **Expo Go SDK 58** en el celular.
- No necesitas Git.

La forma más sencilla es **Laravel Herd para Windows**, que incluye PHP, Composer y Node.js:

```powershell
winget install --id BeyondCode.Herd -e
```

También puedes descargarlo desde:

<https://herd.laravel.com/windows>

Si solo te falta Node.js:

```powershell
winget install OpenJS.NodeJS.LTS
```

Composer también se puede instalar desde:

<https://getcomposer.org/download/>

### Linux

- PHP 8.3+ con las mismas extensiones.
- Composer 2.
- Node.js 20 o 22 LTS.
- Expo Go SDK 58 en el celular.

## Antes de mover la copia ZIP desde Linux (opcional)

Si quieres que la copia sea más liviana y evitar enlaces simbólicos de Linux, puedes borrar las dependencias antes de moverla:

```bash
cd ~/Escritorio/CredencialesITSS
rm -rf app-expo/node_modules backend-laravel/node_modules
rm -f backend-laravel/public/storage
```

El instalador de Windows vuelve a instalar las dependencias de Expo y recrea `public/storage`. Las dependencias del backend no hacen falta para ejecutarlo: el panel de Filament publica sus propios assets y la página raíz tiene estilos de respaldo. Si quieres modificarla, ejecuta `npm install` y `npm run build` dentro de `backend-laravel`.

> Si vienes de la copia ZIP, no borres `backend-laravel/.env` ni `backend-laravel/database/database.sqlite`; si clonaste desde GitHub, no existen y el instalador los crea.

## Instalación automática en Windows

1. Copia o mueve la carpeta completa a una ruta corta, por ejemplo:

   ```text
   C:\CredencialesITSS
   ```

2. Abre **PowerShell** en esa carpeta. Cierra antes cualquier servidor de Laravel o Expo que esté usando la carpeta.

3. Si no tienes PHP, Composer ni Node.js, instala Laravel Herd con:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\setup-windows.ps1 -InstallHerd
   ```

   Abre Laravel Herd y completa el onboarding para que descargue PHP y Node.js. Luego cierra y abre PowerShell de nuevo.

4. Ejecuta el instalador del proyecto:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\setup-windows.ps1
   ```

El script hace lo siguiente:

- Verifica PHP 8.3+, sus extensiones, Composer, Node.js y npm.
- Ejecuta `composer install` y `npm install` para completar las dependencias.
- Si detecta un `node_modules` creado en Linux, lo reinstala para Windows.
- Si no puede borrar `node_modules`, se detiene y pide cerrar Expo o Node.js.
- Conserva el `.env` y la base de datos `database.sqlite` existentes.
- Genera `APP_KEY` solo si falta.
- Crea y siembra la base de datos solo si no existe.
- Aplica migraciones pendientes si la base ya existe.
- Recrea `public/storage`.
- Limpia cachés de Laravel.
- Publica los assets de Filament si faltan.

Si falta PHP, Composer o Node.js, el script se detiene y muestra el comando o enlace exacto para instalarlo. También puedes usar `-InstallHerd` para instalar PHP, Composer y Node.js de una vez. Las dependencias del proyecto (Composer y npm) sí se instalan automáticamente.

## Ejecutar en Windows

Abre **dos terminales de PowerShell**.

### Terminal 1 — Backend

```powershell
cd C:\CredencialesITSS\backend-laravel
php artisan serve --host=0.0.0.0 --port=8000
```

Debe mostrar:

```text
Server running on [http://0.0.0.0:8000]
```

### Terminal 2 — App Expo

```powershell
cd C:\CredencialesITSS\app-expo
npm run lan
```

El lanzador detecta la IP de la PC y muestra un QR parecido a:

```text
exp://192.168.1.50:8081
```

Escanéalo con **Expo Go** desde el celular, en la misma red Wi-Fi.

Si la IP detectada no es la correcta:

```powershell
$env:EXPO_LAN_IP="192.168.1.50"
npm run lan
```

Cambia `192.168.1.50` por la IPv4 de tu PC. Puedes verla con:

```powershell
ipconfig
```

## Usuarios de prueba

### App Expo (estudiante)

Si clonaste desde GitHub o creaste la base con `php artisan migrate --seed`:

```text
Correo:      alumno@itss.edu.mx
Contraseña:  Password123!
Matrícula:   22E20001
Credencial:  ITSS-2026-0001
```

Si conservas la base de datos incluida en el ZIP, la contraseña cambia:

```text
Correo:      alumno@itss.edu.mx
Contraseña:  Admin1234!
```

### Panel administrativo Filament

```text
URL:         http://localhost:8000/admin
Correo:      admin@itss.edu.mx
Contraseña:  Admin1234!
```

## Probar el lector de QR

1. En la PC abre `http://localhost:8000/admin`.
2. Inicia sesión con el usuario administrador.
3. Entra a **Verificar credencial**.
4. Selecciona el evento **Congreso Tecnológico ITSS**.
5. Inicia el escáner y apunta la webcam al QR que muestra la app en el celular.
6. El lector debe reconocer la URL `/credencial/{token}`, extraer el token y mostrar los datos del alumno.

> La cámara del navegador requiere `localhost` o HTTPS. Si abres el panel desde el navegador del celular usando `http://192.168.1.50:8000`, el navegador puede bloquear la cámara.

## Firewall de Windows

Al primer arranque, Windows puede preguntar si permitir PHP y Node.js. Acepta en **redes privadas**.

Si no aparece el aviso, abre PowerShell **como administrador** y ejecuta:

```powershell
New-NetFirewallRule -DisplayName "Credenciales ITSS Laravel 8000" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow -Profile Private
New-NetFirewallRule -DisplayName "Credenciales ITSS Expo 8081" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow -Profile Private
```

También verifica que la red Wi-Fi de Windows esté configurada como **Private** (Privada), no como Public.

## Instalación manual en Windows

Si prefieres no usar el script:

### Backend

```powershell
cd C:\CredencialesITSS\backend-laravel
composer install

# Solo si no existe .env:
copy .env.example .env
php artisan key:generate

# Si ya llevas database.sqlite, solo aplica migraciones pendientes:
php artisan migrate --force

# Si NO llevas la base de datos:
# New-Item -ItemType File -Force database\database.sqlite
# php artisan migrate --seed --force

php artisan optimize:clear
php artisan storage:link
php artisan serve --host=0.0.0.0 --port=8000
```

Si `storage:link` falla en Windows, activa el **Modo para desarrolladores** o ejecuta PowerShell como administrador. También puedes usar una unión de directorios:

```powershell
cmd /c mklink /J "public\storage" "..\storage\app\public"
```

### App Expo

```powershell
cd C:\CredencialesITSS\app-expo

# Si vienes de Linux y traes node_modules, bórralo primero:
# Remove-Item node_modules -Recurse -Force

npm install
npm run lan
```

## Linux

En Linux se usan los mismos comandos, cambiando las rutas:

```bash
cd ~/CredencialesITSS/backend-laravel
composer install
php artisan optimize:clear
php artisan serve --host=0.0.0.0 --port=8000
```

En otra terminal:

```bash
cd ~/CredencialesITSS/app-expo
npm install
npm run lan
```

Si usas UFW:

```bash
sudo ufw allow 8000/tcp
sudo ufw allow 8081/tcp
```

## Solución de problemas

### `php` o `composer` no se reconocen

Cierra y vuelve a abrir PowerShell después de instalar Laravel Herd o PHP.
Verifica que estén en el `PATH`:

```powershell
php -v
composer --version
```

### Faltan extensiones de PHP

Actívalas en `php.ini`:

```ini
extension=pdo_sqlite
extension=sqlite3
extension=mbstring
extension=openssl
extension=fileinfo
extension=zip
extension=curl
```

O usa Laravel Herd, que ya incluye las extensiones necesarias.

### `npm install` falla

Borra `node_modules` y `package-lock.json`, y vuelve a intentar:

```powershell
cd C:\CredencialesITSS\app-expo
Remove-Item node_modules -Recurse -Force
Remove-Item package-lock.json -Force
npm install
```

Verifica que tengas Node.js 20.19+ o 22 LTS:

```powershell
node -v
npm -v
```

### Expo muestra una IP equivocada

Fuerza la IP manualmente:

```powershell
$env:EXPO_LAN_IP="192.168.1.50"
npm run lan
```

O crea `app-expo\.env` a partir de `app-expo\.env.example` y ajusta:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.50:8000/api
```

Después de crear o cambiar `app-expo\.env`, detén y vuelve a iniciar Expo con `npm run lan`.

### `npm run lan` no inicia Expo

Usa directamente Expo CLI:

```powershell
cd C:\CredencialesITSS\app-expo
npx expo start --lan --go
```

Si la IP sigue siendo incorrecta:

```powershell
$env:REACT_NATIVE_PACKAGER_HOSTNAME="192.168.1.50"
npx expo start --lan --go
```

### El celular no conecta con el backend

- Confirma que el celular y la PC estén en la misma red Wi-Fi.
- Confirma que Laravel esté corriendo en `0.0.0.0:8000`.
- Revisa el Firewall de Windows en red privada.
- Prueba abrir en el navegador del celular: `http://192.168.1.50:8000`.
- Si no abre, el firewall o la red están bloqueando el puerto 8000.
- Si la red Wi-Fi tiene aislamiento de clientes (común en redes públicas), usa un punto de acceso móvil o una red privada.

### El panel de Filament se ve sin estilos

```powershell
cd C:\CredencialesITSS\backend-laravel
php artisan filament:assets
php artisan optimize:clear
```

### La cámara del verificador no abre

Usa `http://localhost:8000/admin` en la PC, no la IP de la red.
Los navegadores solo permiten cámara en `localhost` o HTTPS.

### La base de datos no existe o está vacía

```powershell
cd C:\CredencialesITSS\backend-laravel
New-Item -ItemType File -Force database\database.sqlite
php artisan migrate --seed --force
```

## Seguridad

- Cambia las contraseñas de prueba antes de usar el sistema fuera de la computadora local.
- No publiques `.env` ni `database/database.sqlite` en repositorios públicos.
- Para producción usa HTTPS, una base de datos administrada y variables de entorno propias.
