# Credenciales ITSS

Sistema de credencial digital para estudiantes:

- Backend **Laravel 13** + panel administrativo **Filament 5**.
- API REST con **Laravel Sanctum**.
- App móvil **Expo SDK 58**.
- Base de datos **SQLite** de demostración.

> **Importante:** este repositorio no incluye `.env` ni `database/database.sqlite`.
> Los instaladores los crean automáticamente. No subas esos archivos al repositorio.

Necesitas conexión a internet la primera vez para descargar las dependencias.

---

## Inicio rápido

### Windows

> Usa exactamente la ruta **`C:\CredencialesITSS`**. No dejes el proyecto en Descargas, en el Escritorio con OneDrive ni en una ruta larga.
>
> Si es tu primera vez y no tienes PHP, Composer ni Node.js, instala Laravel Herd antes de continuar. Está explicado en **Windows: instalación paso a paso**.

1. En GitHub, pulsa **Code → Download ZIP**.
2. Descomprime y mueve la carpeta a `C:\CredencialesITSS`.
   - Si el ZIP crea una carpeta como `CredencialesITSS-main`, renómbrala a `CredencialesITSS`.
3. Abre PowerShell y ejecuta:
   ```powershell
   cd C:\CredencialesITSS
   powershell -NoProfile -ExecutionPolicy Bypass -File .\setup-windows.ps1
   ```
4. Abre dos terminales:
   - **Backend:**
     ```powershell
     cd C:\CredencialesITSS\backend-laravel
     php artisan serve --host=0.0.0.0 --port=8000
     ```
   - **App:**
     ```powershell
     cd C:\CredencialesITSS\app-expo
     npm run lan
     ```
5. Escanea el QR con **Expo Go** desde el celular, en la misma red Wi-Fi.

### Linux

> Usa exactamente la ruta **`~/CredencialesITSS`**. Todos los comandos de esta guía usan esa ruta.
>
> Si es tu primera vez y no tienes PHP, Composer ni Node.js, instálalos antes de continuar. Está explicado en **Linux: instalación paso a paso**.

1. En GitHub, pulsa **Code → Download ZIP** y descomprime en `~/CredencialesITSS`. Si el ZIP crea una carpeta como `CredencialesITSS-main`, renómbrala a `CredencialesITSS`.
   - También puedes clonar con Git:
     ```bash
     git clone https://github.com/TU-USUARIO/CredencialesITSS.git ~/CredencialesITSS
     ```
     Cambia `TU-USUARIO` por tu usuario. La URL exacta está en **Code → HTTPS**.
2. Abre una terminal y ejecuta:
   ```bash
   cd ~/CredencialesITSS
   chmod +x setup-linux.sh
   ./setup-linux.sh
   ```
3. Abre dos terminales:
   - **Backend:**
     ```bash
     cd ~/CredencialesITSS/backend-laravel
     php artisan serve --host=0.0.0.0 --port=8000
     ```
   - **App:**
     ```bash
     cd ~/CredencialesITSS/app-expo
     npm run lan
     ```
4. Escanea el QR con **Expo Go** desde el celular, en la misma red Wi-Fi.

---

## Usuarios de prueba

| Acceso | Correo | Contraseña |
|---|---|---|
| Panel admin (`/admin`) | `admin@itss.edu.mx` | `Admin1234!` |
| App Expo (estudiante) | `alumno@itss.edu.mx` | `Password123!` |

Datos del estudiante:

- Matrícula: `22E20001`
- Credencial: `ITSS-2026-0001`

> Si vienes de un ZIP con la base incluida, el alumno usa `Admin1234!`; los demás datos son iguales.

---

## Windows: instalación paso a paso

### 1. Requisitos

- Windows 10 u 11.
- PHP 8.3 o superior.
- Composer 2.
- Node.js 20.19+ o 22 LTS.
- **Expo Go** instalado en el celular.
- Git es opcional: si no lo tienes, descarga el ZIP.

### 2. Coloca el proyecto en `C:\CredencialesITSS`

La ruta recomendada es siempre:

```text
C:\CredencialesITSS
```

**¿Por qué en `C:\`?**

- Evita errores de rutas largas en Windows.
- Evita problemas si el Escritorio está sincronizado con OneDrive.
- Todos los comandos de esta guía funcionan tal cual.

Si usas Git:

```powershell
cd C:\
git clone https://github.com/TU-USUARIO/CredencialesITSS.git CredencialesITSS
```

Cambia `TU-USUARIO` por tu usuario. La URL exacta está en **Code → HTTPS**.

### 3. Instala PHP, Composer y Node.js

La forma más fácil es **Laravel Herd**:

```powershell
winget install --id BeyondCode.Herd -e
```

Si no tienes `winget`, descarga Laravel Herd desde <https://herd.laravel.com/windows>.

1. Abre Laravel Herd y completa el onboarding.
2. Cierra y vuelve a abrir PowerShell.

Si solo te falta Node.js:

```powershell
winget install OpenJS.NodeJS.LTS
```

Composer también se puede instalar desde <https://getcomposer.org/download/>.

### 4. Ejecuta el instalador

```powershell
cd C:\CredencialesITSS
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup-windows.ps1
```

El instalador hace lo siguiente:

- Instala las dependencias de Laravel y Expo.
- Crea `.env` y genera `APP_KEY`.
- Crea `database/database.sqlite` y carga los datos de prueba.
- Publica los estilos del panel de Filament.
- Crea `public/storage`.
- Limpia las cachés de Laravel.

> Si el instalador se detiene, lee el mensaje: te dice exactamente qué falta.

### 5. Arranca el sistema

Abre **dos terminales de PowerShell**.

**Terminal 1 — Backend:**

```powershell
cd C:\CredencialesITSS\backend-laravel
php artisan serve --host=0.0.0.0 --port=8000
```

Debe aparecer:

```text
Server running on [http://0.0.0.0:8000]
```

**Terminal 2 — App:**

```powershell
cd C:\CredencialesITSS\app-expo
npm run lan
```

Escanea el QR con Expo Go. El celular y la PC deben estar en la misma red Wi-Fi.

### 6. Si el celular no conecta

- Verifica que Laravel esté corriendo en `0.0.0.0:8000`.
- Permite PHP y Node en el Firewall de Windows (red privada).
- Si no aparece el aviso del firewall, abre PowerShell como administrador y ejecuta:

  ```powershell
  New-NetFirewallRule -DisplayName "Credenciales ITSS Laravel 8000" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow -Profile Private
  New-NetFirewallRule -DisplayName "Credenciales ITSS Expo 8081" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow -Profile Private
  ```

- Si la IP de Expo es incorrecta:

  ```powershell
  $env:EXPO_LAN_IP="192.168.1.50"
  npm run lan
  ```

  Cambia `192.168.1.50` por la IPv4 de tu PC. Puedes verla con:

  ```powershell
  ipconfig
  ```

---

## Linux: instalación paso a paso

### 1. Requisitos

- PHP 8.3 o superior con las extensiones: `pdo_sqlite`, `sqlite3`, `mbstring`, `openssl`, `fileinfo`, `zip` y `curl`.
- Composer 2.
- Node.js 20.19+ o 22 LTS.
- **Expo Go** instalado en el celular.
- Git es opcional: si no lo tienes, descarga el ZIP.

En **Ubuntu, Debian o Linux Mint**:

```bash
sudo apt update
sudo apt install -y php8.3-cli php8.3-sqlite3 php8.3-mbstring php8.3-xml php8.3-curl php8.3-zip composer git curl
```

> Si tu distro no tiene PHP 8.3, usa el PPA de Ondřej:
> <https://launchpad.net/~ondrej/+archive/ubuntu/php>

Node.js de los repositorios de Ubuntu suele ser viejo (18.x). Instala Node 22 con:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

Verifica las versiones:

```bash
php -v
composer --version
node -v
npm -v
```

### 2. Coloca el proyecto en `~/CredencialesITSS`

**Opción A — Descargar ZIP:**

1. En GitHub, pulsa **Code → Download ZIP**.
2. Descomprime y mueve la carpeta a `~/CredencialesITSS`.

**Opción B — Clonar con Git:**

```bash
git clone https://github.com/TU-USUARIO/CredencialesITSS.git ~/CredencialesITSS
```

Cambia `TU-USUARIO` por tu usuario. La URL exacta está en **Code → HTTPS**.

Todos los comandos de esta guía usan `~/CredencialesITSS`.

### 3. Ejecuta el instalador

```bash
cd ~/CredencialesITSS
chmod +x setup-linux.sh
./setup-linux.sh
```

Hace lo mismo que el instalador de Windows:

- Instala las dependencias de Laravel y Expo.
- Crea `.env` y genera `APP_KEY`.
- Crea y siembra la base SQLite.
- Publica los assets de Filament.
- Crea `public/storage`.
- Limpia las cachés de Laravel.

> Si el script se detiene, lee el mensaje: te dice exactamente qué falta instalar.

### 4. Arranca el sistema

Abre **dos terminales**.

**Terminal 1 — Backend:**

```bash
cd ~/CredencialesITSS/backend-laravel
php artisan serve --host=0.0.0.0 --port=8000
```

Debe aparecer:

```text
Server running on [http://0.0.0.0:8000]
```

**Terminal 2 — App:**

```bash
cd ~/CredencialesITSS/app-expo
npm run lan
```

Escanea el QR con Expo Go. El celular y la PC deben estar en la misma red Wi-Fi.

### 5. Firewall en Linux

Si usas UFW:

```bash
sudo ufw allow 8000/tcp
sudo ufw allow 8081/tcp
```

### 6. Si el celular no conecta

- Confirma que la PC y el celular estén en la misma red Wi-Fi.
- Confirma que Laravel esté corriendo en `0.0.0.0:8000`.
- Revisa el firewall con `sudo ufw status`.
- Si la IP de Expo es incorrecta:

  ```bash
  EXPO_LAN_IP="192.168.1.50" npm run lan
  ```

  Cambia `192.168.1.50` por la IPv4 de tu PC. Puedes verla con:

  ```bash
  ip a
  ```

---

## Probar el lector de QR

1. Abre `http://localhost:8000/admin` en la PC.
2. Inicia sesión con `admin@itss.edu.mx` / `Admin1234!`.
3. Entra a **Verificar credencial**.
4. Selecciona el evento **Congreso Tecnológico ITSS**.
5. Inicia el escáner y apunta la webcam al QR que muestra la app.

> La cámara solo funciona en `localhost` o HTTPS. Abre el panel desde la PC, no desde la IP de la red en el celular.

---

## Si algo falla

### Windows

| Problema | Solución |
|---|---|
| `php`, `composer` o `node` no se reconoce | Cierra y abre PowerShell. Si sigue, instala Laravel Herd o Node.js. |
| Faltan extensiones de PHP | Usa Laravel Herd o actívalas en `php.ini`. |
| `npm install` falla | Borra `C:\CredencialesITSS\app-expo\node_modules` y `package-lock.json`, y vuelve a ejecutar el instalador. |
| El panel de Filament se ve sin estilos | `cd C:\CredencialesITSS\backend-laravel`, luego `php artisan filament:assets` y `php artisan optimize:clear`. |
| La base no existe o está vacía | Vuelve a ejecutar `setup-windows.ps1`; crea y siembra la base si falta. |
| La cámara no abre | Usa `http://localhost:8000/admin`, no la IP de la red. |

### Linux

| Problema | Solución |
|---|---|
| `php`, `composer` o `node` no se encuentra | Instala los requisitos de la sección Linux. |
| `Permiso denegado` al ejecutar el script | Ejecuta `chmod +x setup-linux.sh` y vuelve a intentar. |
| Faltan extensiones de PHP | `sudo apt install php8.3-sqlite3 php8.3-mbstring php8.3-curl php8.3-zip`. |
| `npm install` falla | Borra `~/CredencialesITSS/app-expo/node_modules` y `package-lock.json`, y vuelve a ejecutar `./setup-linux.sh`. |
| El panel de Filament se ve sin estilos | `cd ~/CredencialesITSS/backend-laravel`, luego `php artisan filament:assets` y `php artisan optimize:clear`. |
| La base no existe o está vacía | Vuelve a ejecutar `./setup-linux.sh`; crea y siembra la base si falta. |
| No se puede escribir en `storage` | `cd ~/CredencialesITSS/backend-laravel` y ejecuta `chmod -R u+rwX storage bootstrap/cache`. |
| La cámara no abre | Usa `http://localhost:8000/admin`, no la IP de la red. |

---

## Seguridad

- Cambia las contraseñas de prueba antes de usar el sistema fuera de tu computadora.
- No subas `.env` ni `database/database.sqlite` al repositorio.
- Para producción usa HTTPS, una base de datos administrada y variables de entorno propias.
