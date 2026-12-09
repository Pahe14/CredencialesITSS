#requires -Version 5.1
<#
.SYNOPSIS
    Prepara Credenciales ITSS para ejecutarse en Windows.
.DESCRIPTION
    Verifica PHP, Composer, Node.js y npm. Instala las dependencias de Composer
    y npm, conserva .env y database.sqlite, y recrea los enlaces y cachés
    necesarios para que el proyecto funcione en Windows.
#>

param(
    [switch]$InstallHerd
)

$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$backend = Join-Path $root 'backend-laravel'
$app = Join-Path $root 'app-expo'

function Write-Step {
    param([string]$Message)
    Write-Host "`n==> $Message" -ForegroundColor Cyan
}

function Write-Ok {
    param([string]$Message)
    Write-Host "OK: $Message" -ForegroundColor Green
}

function Write-Warn {
    param([string]$Message)
    Write-Host "AVISO: $Message" -ForegroundColor Yellow
}

function Stop-Setup {
    param([string]$Message)
    Write-Host "`nERROR: $Message" -ForegroundColor Red
    exit 1
}

function Test-Tool {
    param([string]$Name)
    return [bool](Get-Command $Name -ErrorAction SilentlyContinue)
}

function Show-ToolHelp {
    Write-Host @"
Faltan herramientas del sistema. Instálalas y vuelve a ejecutar este script:

  PHP 8.3+, Composer y Node.js:
    winget install --id BeyondCode.Herd -e
    https://herd.laravel.com/windows

  Si solo te falta Node.js:
    winget install OpenJS.NodeJS.LTS

  Si solo te falta Composer:
    https://getcomposer.org/download/

Después de instalar, abre Laravel Herd una vez y completa el onboarding.
Luego cierra y abre PowerShell para actualizar el PATH.
"@ -ForegroundColor Yellow
}

if ($root -match 'OneDrive' -or $root.Length -gt 80) {
    Write-Warn 'Para evitar problemas de rutas largas o OneDrive, se recomienda mover el proyecto a C:\CredencialesITSS.'
}

if ($InstallHerd) {
    Write-Step 'Instalando Laravel Herd (PHP, Composer y Node.js)'

    if (-not (Test-Tool 'winget')) {
        Stop-Setup 'winget no está disponible. Descarga Laravel Herd desde https://herd.laravel.com/windows'
    }

    winget install --id BeyondCode.Herd -e --accept-package-agreements --accept-source-agreements

    if ($LASTEXITCODE -ne 0) {
        Stop-Setup 'La instalación de Laravel Herd falló. Descárgalo manualmente desde https://herd.laravel.com/windows'
    }

    Write-Host "`nHerd se instaló correctamente." -ForegroundColor Green
    Write-Host 'Abre Laravel Herd y completa el onboarding para descargar PHP y Node.js.'
    Write-Host 'Luego cierra y abre PowerShell de nuevo y ejecuta:'
    Write-Host '  powershell -NoProfile -ExecutionPolicy Bypass -File .\setup-windows.ps1'
    exit 0
}

if (-not (Test-Path $backend)) {
    Stop-Setup "No existe la carpeta $backend."
}

if (-not (Test-Path $app)) {
    Stop-Setup "No existe la carpeta $app."
}

# ---------------------------------------------------------------------------
# PHP
# ---------------------------------------------------------------------------
Write-Step 'Verificando PHP'

if (-not (Test-Tool 'php')) {
    Show-ToolHelp
    Stop-Setup 'No se encontró php en el PATH.'
}

$phpVersionText = (php -r "echo PHP_VERSION;").Trim()

try {
    $phpVersion = [version]$phpVersionText
}
catch {
    Stop-Setup "No se pudo interpretar la versión de PHP: $phpVersionText"
}

if ($phpVersion -lt [version]'8.3.0') {
    Stop-Setup "PHP $phpVersionText es demasiado antiguo. Laravel 13 requiere PHP 8.3 o superior."
}

$requiredExtensions = @(
    'pdo_sqlite',
    'sqlite3',
    'mbstring',
    'openssl',
    'fileinfo',
    'zip',
    'curl'
)

$loadedExtensions = @(php -m | ForEach-Object { $_.Trim() })
$missingExtensions = @(
    $requiredExtensions | Where-Object { $loadedExtensions -notcontains $_ }
)

if ($missingExtensions.Count -gt 0) {
    Stop-Setup (
        'Faltan extensiones de PHP: ' +
        ($missingExtensions -join ', ') +
        '. Actívalas en php.ini o usa Laravel Herd.'
    )
}

Write-Ok "PHP $phpVersionText"

# ---------------------------------------------------------------------------
# Composer
# ---------------------------------------------------------------------------
Write-Step 'Verificando Composer'

if (-not (Test-Tool 'composer')) {
    Show-ToolHelp
    Stop-Setup 'No se encontró composer en el PATH.'
}

$composerVersion = (composer --version --no-ansi 2>&1 | Select-Object -First 1)

if ($composerVersion -notmatch 'Composer version 2\.') {
    Stop-Setup 'Se necesita Composer 2. Instálalo desde https://getcomposer.org/download/'
}

Write-Ok $composerVersion

# ---------------------------------------------------------------------------
# Node.js y npm
# ---------------------------------------------------------------------------
Write-Step 'Verificando Node.js y npm'

if (-not (Test-Tool 'node')) {
    Show-ToolHelp
    Stop-Setup 'No se encontró node en el PATH.'
}

if (-not (Test-Tool 'npm')) {
    Show-ToolHelp
    Stop-Setup 'No se encontró npm en el PATH.'
}

$nodeVersionText = (node -v).Trim().TrimStart('v')

try {
    $nodeVersion = [version]$nodeVersionText
}
catch {
    Stop-Setup "No se pudo interpretar la versión de Node.js: $nodeVersionText"
}

if ($nodeVersion -lt [version]'20.0.0') {
    Stop-Setup "Node.js $nodeVersionText es demasiado antiguo. Instala Node.js 20 LTS o superior."
}

if ($nodeVersion -lt [version]'20.19.0') {
    Write-Warn 'Se recomienda Node.js 20.19+ o 22 LTS para Expo SDK 58.'
}

if ($nodeVersion.Major -gt 22) {
    Write-Warn "Node.js $nodeVersionText es más nuevo que la versión recomendada (22 LTS). Si Expo falla, usa Node 22."
}

Write-Ok "Node.js $nodeVersionText / npm $((npm -v).Trim())"

# ---------------------------------------------------------------------------
# Limpiar cachés que puedan venir de Linux
# ---------------------------------------------------------------------------
Write-Step 'Limpiando cachés de Laravel'

$bootstrapCache = Join-Path $backend 'bootstrap\cache'
if (Test-Path $bootstrapCache) {
    Get-ChildItem $bootstrapCache -Filter '*.php' -File -ErrorAction SilentlyContinue |
        Remove-Item -Force -ErrorAction SilentlyContinue
}

$compiledViews = Join-Path $backend 'storage\framework\views'
if (Test-Path $compiledViews) {
    Get-ChildItem $compiledViews -Filter '*.php' -File -ErrorAction SilentlyContinue |
        Remove-Item -Force -ErrorAction SilentlyContinue
}

Write-Ok 'Cachés eliminadas'

# ---------------------------------------------------------------------------
# Backend Laravel
# ---------------------------------------------------------------------------
Write-Step 'Preparando backend Laravel'

Push-Location $backend

try {
    if (-not (Test-Path '.env')) {
        if (-not (Test-Path '.env.example')) {
            Stop-Setup 'No existe backend-laravel\.env ni .env.example.'
        }

        Copy-Item '.env.example' '.env'
        Write-Ok 'Se creó backend-laravel\.env desde .env.example'
    }

    Write-Step 'Instalando dependencias de Composer'
    composer install --no-interaction --prefer-dist

    if ($LASTEXITCODE -ne 0) {
        Stop-Setup 'composer install falló. Revisa las extensiones de PHP y tu conexión a internet.'
    }

    $envContent = Get-Content '.env' -Raw

    if ($envContent -notmatch '(?m)^APP_KEY=base64:') {
        php artisan key:generate --force

        if ($LASTEXITCODE -ne 0) {
            Stop-Setup 'No se pudo generar APP_KEY.'
        }

        Write-Ok 'APP_KEY generada'
    }

    php artisan package:discover --ansi

    if ($LASTEXITCODE -ne 0) {
        Write-Warn 'No se pudo regenerar el descubrimiento de paquetes.'
    }

    $dbFile = Join-Path $backend 'database\database.sqlite'
    $dbExists = Test-Path $dbFile
    $dbIsEmpty = $false

    if ($dbExists) {
        $dbIsEmpty = (Get-Item $dbFile).Length -eq 0
    }
    else {
        New-Item -ItemType File -Force $dbFile | Out-Null
        Write-Ok 'Se creó database\database.sqlite'
    }

    if (-not $dbExists -or $dbIsEmpty) {
        if ($dbIsEmpty) {
            Write-Warn 'La base de datos estaba vacía; se crearán las tablas y los datos de prueba.'
        }

        php artisan migrate --seed --force

        if ($LASTEXITCODE -ne 0) {
            Stop-Setup 'No se pudo crear/migrar la base de datos.'
        }
    }
    else {
        Write-Ok 'Se conserva la base de datos existente'

        php artisan migrate --force

        if ($LASTEXITCODE -ne 0) {
            Write-Warn 'No se pudieron aplicar migraciones pendientes. Revisa el error anterior.'
        }
    }

    php artisan optimize:clear

    if ($LASTEXITCODE -ne 0) {
        Write-Warn 'No se pudo limpiar la caché de Laravel.'
    }

    $filamentPaths = @(
        (Join-Path $backend 'public\css\filament'),
        (Join-Path $backend 'public\js\filament'),
        (Join-Path $backend 'public\fonts\filament')
    )

    $filamentMissing = @(
        $filamentPaths | Where-Object { -not (Test-Path $_) }
    )

    if ($filamentMissing.Count -gt 0) {
        Write-Step 'Publicando assets de Filament'
        php artisan filament:assets

        if ($LASTEXITCODE -ne 0) {
            Write-Warn 'No se pudieron publicar los assets de Filament. El panel podría verse sin estilos.'
        }
    }

    $storageLink = Join-Path $backend 'public\storage'
    $storageTarget = Join-Path $backend 'storage\app\public'

    New-Item -ItemType Directory -Force $storageTarget | Out-Null

    $storageItem = Get-Item $storageLink -Force -ErrorAction SilentlyContinue

    if ($storageItem) {
        if (-not $storageItem.PSIsContainer) {
            Remove-Item $storageLink -Force -ErrorAction SilentlyContinue
        }
        elseif (($storageItem.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) {
            $resolved = Resolve-Path $storageLink -ErrorAction SilentlyContinue

            if (-not $resolved) {
                cmd /c rmdir "$storageLink" | Out-Null
            }
        }
        else {
            # Al copiar desde Linux, el enlace puede convertirse en una carpeta real.
            # Pasa su contenido al almacenamiento real y la reemplaza por una unión.
            Get-ChildItem $storageLink -Force -ErrorAction SilentlyContinue | ForEach-Object {
                Copy-Item $_.FullName $storageTarget -Recurse -Force -ErrorAction SilentlyContinue
            }

            Remove-Item $storageLink -Recurse -Force -ErrorAction SilentlyContinue
        }
    }

    if (-not (Test-Path $storageLink)) {
        php artisan storage:link 2>$null

        if (-not (Test-Path $storageLink)) {
            cmd /c mklink /J "$storageLink" "..\storage\app\public" | Out-Null
        }
    }

    $storageReady = $false

    if (Test-Path $storageLink) {
        $finalStorage = Get-Item $storageLink -Force -ErrorAction SilentlyContinue

        if ($finalStorage -and (($finalStorage.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0)) {
            $finalTarget = Resolve-Path $storageLink -ErrorAction SilentlyContinue
            $storageReady = [bool]$finalTarget
        }
    }

    if ($storageReady) {
        Write-Ok 'public\storage enlazado'
    }
    else {
        Write-Warn 'No se pudo crear public\storage. Las fotos podrían no mostrarse, pero el QR sí funciona.'
    }
}
finally {
    Pop-Location
}

# ---------------------------------------------------------------------------
# App Expo
# ---------------------------------------------------------------------------
Write-Step 'Preparando app Expo'

Push-Location $app

try {
    $nodeModules = Join-Path $app 'node_modules'
    $expoCmd = Join-Path $app 'node_modules\.bin\expo.cmd'

    if (Test-Path $nodeModules) {
        if (-not (Test-Path $expoCmd)) {
            Write-Warn 'Se detectaron node_modules de Linux; se reinstalarán para Windows.'
            cmd /c rmdir /s /q "node_modules" | Out-Null

            if (Test-Path $nodeModules) {
                Stop-Setup 'No se pudo borrar app-expo\node_modules. Cierra Expo o Node.js y vuelve a ejecutar el script.'
            }
        }
    }

    Remove-Item (Join-Path $app '.expo') -Recurse -Force -ErrorAction SilentlyContinue

    Write-Step 'Instalando dependencias de npm'
    npm install

    if ($LASTEXITCODE -ne 0) {
        Write-Warn 'npm install falló. Reintentando sin package-lock.json...'

        Remove-Item (Join-Path $app 'package-lock.json') -Force -ErrorAction SilentlyContinue
        cmd /c rmdir /s /q "node_modules" | Out-Null

        if (Test-Path $nodeModules) {
            Stop-Setup 'No se pudo borrar app-expo\node_modules. Cierra Expo o Node.js y vuelve a ejecutar el script.'
        }

        npm install

        if ($LASTEXITCODE -ne 0) {
            Stop-Setup 'npm install falló. Revisa Node.js, tu conexión a internet y el firewall.'
        }
    }

    if (-not (Test-Path $expoCmd)) {
        Stop-Setup 'No se encontró node_modules\.bin\expo.cmd después de npm install.'
    }

    Write-Ok 'Dependencias de Expo instaladas'
}
finally {
    Pop-Location
}

# ---------------------------------------------------------------------------
# Resumen
# ---------------------------------------------------------------------------
Write-Host "`n==============================================================" -ForegroundColor Green
Write-Host '  TODO LISTO' -ForegroundColor Green
Write-Host '==============================================================' -ForegroundColor Green
Write-Host "`nAbre dos terminales:`n"
Write-Host '1) Backend Laravel:'
Write-Host "   cd `"$backend`""
Write-Host '   php artisan serve --host=0.0.0.0 --port=8000'
Write-Host "`n2) App Expo:"
Write-Host "   cd `"$app`""
Write-Host '   npm run lan'
Write-Host "`nSi la IP detectada no es la correcta:"
Write-Host '   $env:EXPO_LAN_IP="192.168.1.50"; npm run lan'
Write-Host "`nUsuarios de prueba (base nueva):"
Write-Host '   Alumno: alumno@itss.edu.mx / Password123!'
Write-Host '   Admin:  admin@itss.edu.mx / Admin1234!'
Write-Host 'Si conservas una base de un ZIP anterior, el alumno usa Admin1234!.'
