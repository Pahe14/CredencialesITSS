#!/usr/bin/env bash
#
# Instalador de Credenciales ITSS para Linux.
# Hace lo mismo que setup-windows.ps1: dependencias, .env, APP_KEY,
# base de datos SQLite con datos de prueba, assets y enlaces.
#
set -Eeuo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND="$ROOT/backend-laravel"
APP="$ROOT/app-expo"

if [ -t 1 ]; then
    C_RESET=$'\033[0m'
    C_CYAN=$'\033[36m'
    C_GREEN=$'\033[32m'
    C_YELLOW=$'\033[33m'
    C_RED=$'\033[31m'
else
    C_RESET=''
    C_CYAN=''
    C_GREEN=''
    C_YELLOW=''
    C_RED=''
fi

step() { printf '\n%s==> %s%s\n' "$C_CYAN" "$1" "$C_RESET"; }
ok()   { printf '%sOK:%s %s\n' "$C_GREEN" "$C_RESET" "$1"; }
warn() { printf '%sAVISO:%s %s\n' "$C_YELLOW" "$C_RESET" "$1"; }
fail() { printf '\n%sERROR:%s %s\n' "$C_RED" "$C_RESET" "$1" >&2; exit 1; }

has() { command -v "$1" >/dev/null 2>&1; }

usage() {
    cat <<'EOF'
Uso: ./setup-linux.sh

Prepara Credenciales ITSS en Linux:
  - Verifica PHP 8.3+, Composer y Node.js.
  - Instala dependencias de Laravel y Expo.
  - Crea .env, APP_KEY y la base SQLite con datos de prueba.
  - Publica los assets de Filament y crea public/storage.

Después de ejecutarlo, abre dos terminales:
  1) cd backend-laravel && php artisan serve --host=0.0.0.0 --port=8000
  2) cd app-expo && npm run lan
EOF
}

case "${1:-}" in
    -h|--help)
        usage
        exit 0
        ;;
    "")
        ;;
    *)
        fail "Opción no reconocida: $1. Usa --help."
        ;;
esac

if [ "$(uname -s)" != "Linux" ]; then
    warn "Este script está pensado para Linux."
fi

[ -d "$BACKEND" ] || fail "No existe la carpeta $BACKEND."
[ -d "$APP" ] || fail "No existe la carpeta $APP."

# ---------------------------------------------------------------------------
# PHP
# ---------------------------------------------------------------------------
step "Verificando PHP"

if ! has php; then
    fail "No se encontró php. Instala PHP 8.3+ con las extensiones pdo_sqlite, sqlite3, mbstring, openssl, fileinfo, zip y curl."
fi

PHP_VERSION="$(php -r 'echo PHP_VERSION;')"
if ! php -r 'exit(version_compare(PHP_VERSION, "8.3.0", ">=") ? 0 : 1);'; then
    fail "PHP $PHP_VERSION es demasiado antiguo. Se necesita PHP 8.3 o superior."
fi

REQUIRED_EXTENSIONS=(pdo_sqlite sqlite3 mbstring openssl fileinfo zip curl)
LOADED_EXTENSIONS="$(php -m | tr '[:upper:]' '[:lower:]')"
MISSING_EXTENSIONS=()

for ext in "${REQUIRED_EXTENSIONS[@]}"; do
    if ! grep -qx "$ext" <<< "$LOADED_EXTENSIONS"; then
        MISSING_EXTENSIONS+=("$ext")
    fi
done

if [ "${#MISSING_EXTENSIONS[@]}" -gt 0 ]; then
    fail "Faltan extensiones de PHP: ${MISSING_EXTENSIONS[*]}. En Ubuntu/Debian/Mint: sudo apt install php8.3-sqlite3 php8.3-mbstring php8.3-curl php8.3-zip"
fi

ok "PHP $PHP_VERSION"

# ---------------------------------------------------------------------------
# Composer
# ---------------------------------------------------------------------------
step "Verificando Composer"

if ! has composer; then
    fail "No se encontró composer. Instálalo desde https://getcomposer.org/download/"
fi

COMPOSER_VERSION="$(composer --version --no-ansi 2>/dev/null | head -n 1)"

if ! grep -q 'Composer version 2\.' <<< "$COMPOSER_VERSION"; then
    fail "Se necesita Composer 2. Instálalo desde https://getcomposer.org/download/"
fi

ok "$COMPOSER_VERSION"

# ---------------------------------------------------------------------------
# Node.js y npm
# ---------------------------------------------------------------------------
step "Verificando Node.js y npm"

if ! has node; then
    fail "No se encontró node. Instala Node.js 20.19+ o 22 LTS."
fi

if ! has npm; then
    fail "No se encontró npm."
fi

NODE_VERSION="$(node -p 'process.versions.node')"

if [ "$(printf '%s\n' "20.0.0" "$NODE_VERSION" | sort -V | head -n 1)" != "20.0.0" ]; then
    fail "Node.js $NODE_VERSION es demasiado antiguo. Instala Node.js 20.19+ o 22 LTS."
fi

if [ "$(printf '%s\n' "20.19.0" "$NODE_VERSION" | sort -V | head -n 1)" != "20.19.0" ]; then
    warn "Se recomienda Node.js 20.19+ o 22 LTS para Expo SDK 58."
fi

NODE_MAJOR="${NODE_VERSION%%.*}"
if [ "$NODE_MAJOR" -gt 22 ]; then
    warn "Node.js $NODE_VERSION es más nuevo que la versión recomendada (22 LTS). Si Expo falla, usa Node 22."
fi

ok "Node.js $NODE_VERSION / npm $(npm -v)"

# ---------------------------------------------------------------------------
# Limpiar cachés que puedan venir de otro sistema
# ---------------------------------------------------------------------------
step "Limpiando cachés de Laravel"

rm -f "$BACKEND"/bootstrap/cache/*.php 2>/dev/null || true
find "$BACKEND/storage/framework/views" -maxdepth 1 -type f -name '*.php' -delete 2>/dev/null || true

ok "Cachés eliminadas"

# ---------------------------------------------------------------------------
# Backend Laravel
# ---------------------------------------------------------------------------
step "Preparando backend Laravel"

cd "$BACKEND"

if [ ! -f .env ]; then
    if [ ! -f .env.example ]; then
        fail "No existe backend-laravel/.env ni .env.example."
    fi

    cp .env.example .env
    ok "Se creó backend-laravel/.env desde .env.example"
else
    ok "Se conserva backend-laravel/.env"
fi

step "Instalando dependencias de Composer"

if ! composer install --no-interaction --prefer-dist; then
    fail "composer install falló. Revisa tu conexión, las extensiones de PHP y vuelve a intentar."
fi

if ! grep -qE '^APP_KEY=base64:' .env; then
    php artisan key:generate --force || fail "No se pudo generar APP_KEY."
    ok "APP_KEY generada"
fi

php artisan package:discover --ansi >/dev/null 2>&1 || warn "No se pudo regenerar el descubrimiento de paquetes."

DB_FILE="$BACKEND/database/database.sqlite"
DB_IS_NEW=0

if [ ! -f "$DB_FILE" ]; then
    touch "$DB_FILE"
    DB_IS_NEW=1
    ok "Se creó database/database.sqlite"
elif [ ! -s "$DB_FILE" ]; then
    DB_IS_NEW=1
    warn "La base de datos estaba vacía; se crearán las tablas y los datos de prueba."
fi

if [ "$DB_IS_NEW" -eq 1 ]; then
    php artisan migrate --seed --force || fail "No se pudo crear/migrar la base de datos."
else
    ok "Se conserva la base de datos existente"
    php artisan migrate --force || warn "No se pudieron aplicar migraciones pendientes. Revisa el error anterior."
fi

php artisan optimize:clear || warn "No se pudo limpiar la caché de Laravel."

FILAMENT_MISSING=0
for dir in public/css/filament public/js/filament public/fonts/filament; do
    if [ ! -d "$dir" ]; then
        FILAMENT_MISSING=1
    fi
done

if [ "$FILAMENT_MISSING" -eq 1 ]; then
    step "Publicando assets de Filament"
    php artisan filament:assets || warn "No se pudieron publicar los assets de Filament. El panel podría verse sin estilos."
fi

mkdir -p "$BACKEND/storage/app/public"

if [ -L "$BACKEND/public/storage" ] && [ ! -e "$BACKEND/public/storage" ]; then
    rm -f "$BACKEND/public/storage"
fi

if [ ! -e "$BACKEND/public/storage" ]; then
    php artisan storage:link >/dev/null 2>&1 || ln -s ../storage/app/public "$BACKEND/public/storage" 2>/dev/null || true
fi

if [ -e "$BACKEND/public/storage" ]; then
    ok "public/storage listo"
else
    warn "No se pudo crear public/storage. Las fotos podrían no mostrarse, pero el QR sí funciona."
fi

chmod -R u+rwX "$BACKEND/storage" "$BACKEND/bootstrap/cache" 2>/dev/null || true

# ---------------------------------------------------------------------------
# App Expo
# ---------------------------------------------------------------------------
step "Preparando app Expo"

cd "$APP"

if [ -d node_modules ] && [ ! -x node_modules/.bin/expo ]; then
    warn "Se detectaron node_modules de otro sistema; se reinstalarán."
    rm -rf node_modules
fi

rm -rf .expo

step "Instalando dependencias de npm"

if ! npm install; then
    warn "npm install falló. Reintentando sin package-lock.json..."

    rm -f package-lock.json
    rm -rf node_modules

    if ! npm install; then
        fail "npm install falló. Revisa Node.js, tu conexión a internet y vuelve a intentar."
    fi
fi

if [ ! -x node_modules/.bin/expo ]; then
    fail "No se encontró node_modules/.bin/expo después de npm install."
fi

ok "Dependencias de Expo instaladas"

# ---------------------------------------------------------------------------
# Resumen
# ---------------------------------------------------------------------------
printf '\n%s==============================================================%s\n' "$C_GREEN" "$C_RESET"
printf '%s  TODO LISTO%s\n' "$C_GREEN" "$C_RESET"
printf '%s==============================================================%s\n\n' "$C_GREEN" "$C_RESET"

cat <<EOF
Abre dos terminales:

1) Backend Laravel:
   cd "$BACKEND"
   php artisan serve --host=0.0.0.0 --port=8000

2) App Expo:
   cd "$APP"
   npm run lan

Usuarios de prueba (base nueva):
   Panel admin:  admin@itss.edu.mx / Admin1234!
   App móvil:    alumno@itss.edu.mx / Password123!

Si conservas una base de un ZIP anterior, el alumno usa Admin1234!.
EOF
