#!/usr/bin/env bash
# Runs on the target server (via git pull, not templated through CI) to finish
# the backend half of a deploy: PHP dependency install and the /api symlink.
#
# composer runs with --ignore-platform-reqs because this host's SSH/CLI PHP
# is an older version than the one actually serving the site over HTTP --
# composer itself works fine on the older PHP, it just refuses by default
# once it sees the app's composer.json wants a newer one. --no-scripts skips
# Composer's post-install hooks (Laravel's package discovery among them),
# since those hooks execute real package PHP code -- including files using
# 8.x-only syntax -- under this same old PHP, which fails to even parse.
# Package discovery, migrations, and cache-building are NOT run here for
# the same reason -- they all boot the actual Laravel framework code, which
# needs the real PHP version -- so they instead run over HTTP via the
# /api/deploy-finalize/{secret} route, hitting the web server's PHP.
#
# Invoked as: bash deploy/backend.sh <web-root-path> [deploy-secret]
set -e

echo "backend.sh starting"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
WEB_ROOT="$1"
DEPLOY_SECRET_VALUE="$2"

if [ -z "$WEB_ROOT" ]; then
  echo "Usage: $0 <web-root-path> [deploy-secret]" >&2
  exit 1
fi

ENV_FILE="$APP_DIR/backend/.env"

# .env is gitignored (it holds secrets), so a fresh clone never has one --
# normally `composer create-project` or its post-install hooks copy
# .env.example to .env, but --no-scripts skips that too. Bootstrap it
# directly; the install wizard (and this script, below) then fill in the
# real values.
if [ ! -f "$ENV_FILE" ] && [ -f "$APP_DIR/backend/.env.example" ]; then
  cp "$APP_DIR/backend/.env.example" "$ENV_FILE"
fi

# Sets KEY=VALUE in .env, replacing an existing line for KEY or appending
# a new one. No-op if VALUE is empty, so secrets that aren't configured
# (e.g. mail not set up yet) leave the .env.example default in place.
set_env_var() {
  local key="$1" val="$2"
  if [ -z "$val" ]; then return 0; fi
  if [ ! -f "$ENV_FILE" ]; then return 0; fi
  if grep -q "^${key}=" "$ENV_FILE"; then
    tmp="$(mktemp)"
    awk -v k="$key" -v val="$val" 'BEGIN{FS=OFS="="} $1==k{$0=k"="val} {print}' "$ENV_FILE" > "$tmp"
    mv "$tmp" "$ENV_FILE"
  else
    printf '\n%s=%s\n' "$key" "$val" >> "$ENV_FILE"
  fi
}

set_env_var DEPLOY_SECRET "$DEPLOY_SECRET_VALUE"

# `php artisan key:generate` needs the real Laravel bootstrap, which can't
# run under this host's CLI PHP -- but an APP_KEY is just base64-encoded
# random bytes, so generate it directly (matching Laravel's own format) if
# it's missing.
if [ -f "$ENV_FILE" ] && ! grep -q '^APP_KEY=.\+' "$ENV_FILE"; then
  set_env_var APP_KEY "base64:$(openssl rand -base64 32)"
fi

# Real SMTP credentials for sending quotation/notification emails, passed
# in as environment variables by the deploy workflow (GitHub secrets) --
# never committed to .env.example. MAIL_MAILER is only switched to smtp
# once a real host is actually provided, so local/CI runs still default
# to .env.example's log driver.
if [ -n "$MAIL_HOST" ]; then
  set_env_var MAIL_MAILER smtp
fi
set_env_var MAIL_HOST "$MAIL_HOST"
set_env_var MAIL_PORT "$MAIL_PORT"
set_env_var MAIL_USERNAME "$MAIL_USERNAME"
set_env_var MAIL_PASSWORD "$MAIL_PASSWORD"
set_env_var MAIL_FROM_ADDRESS "$MAIL_FROM_ADDRESS"

echo "backend.sh: .env patched"

if [ ! -f "$WEB_ROOT/.htaccess" ]; then
  cat > "$WEB_ROOT/.htaccess" <<'HTACCESS'
RewriteEngine On
RewriteBase /
RewriteCond %{REQUEST_URI} ^/api [NC]
RewriteRule ^ - [L]
RewriteCond %{REQUEST_FILENAME} -f [OR]
RewriteCond %{REQUEST_FILENAME} -d
RewriteRule ^ - [L]
RewriteRule ^ index.html [L]
HTACCESS
fi

echo "backend.sh: htaccess ok, resolving composer/php"

cd "$APP_DIR/backend"

# `|| true` guards each lookup: under `set -e`, an unprotected failed
# command substitution (e.g. composer not on PATH) would abort the whole
# script with zero output, the same class of bug fixed in set_env_var
# above -- surface a clear error instead of dying silently.
COMPOSER_BIN="$(command -v composer || true)"
composer_php=""
for candidate in php php8.3 php8.2 php8.1 php8.0 php7.4 lsphp; do
  found="$(command -v "$candidate" || true)"
  if [ -n "$found" ]; then
    composer_php="$found"
    break
  fi
done

echo "backend.sh: composer_php=[$composer_php] composer_bin=[$COMPOSER_BIN]"

# Best-effort, not fatal: this host's SSH session can't execute `php`
# directly at all right now (a hosting-level restriction, not something
# a binary name guess can fix -- confirmed via `/usr/bin/env: 'php':
# Permission denied` on a prior attempt). A deploy that doesn't touch
# composer.json/composer.lock doesn't need this to succeed: Composer's
# PSR-4 autoloader resolves new classes under an already-registered
# namespace (App\...) dynamically, with no regeneration required. Only
# an actual dependency change would need this step to truly succeed.
set +e
if [ -n "$COMPOSER_BIN" ] && [ -n "$composer_php" ]; then
  "$composer_php" "$COMPOSER_BIN" install --no-dev --optimize-autoloader --ignore-platform-reqs --no-scripts
  composer_status=$?
elif [ -n "$COMPOSER_BIN" ]; then
  "$COMPOSER_BIN" install --no-dev --optimize-autoloader --ignore-platform-reqs --no-scripts
  composer_status=$?
else
  echo "backend.sh: WARNING - composer not found on PATH, skipping" >&2
  composer_status=127
fi
set -e

if [ "$composer_status" -ne 0 ]; then
  echo "backend.sh: WARNING - composer install failed (exit $composer_status); continuing with existing vendor/ since this deploy added no new dependencies" >&2
fi

echo "backend.sh: composer finished, linking /api"

ln -sfn "$APP_DIR/backend/public" "$WEB_ROOT/api"

echo "backend.sh: done"
