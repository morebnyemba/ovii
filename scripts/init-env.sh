#!/usr/bin/env bash
#
# Creates (or completes) the production .env for Ovii.
#
#   ./scripts/init-env.sh                # domain oviira.com
#   ./scripts/init-env.sh example.com    # another domain
#
# What it does:
#   * Copies .env.example to .env if .env doesn't exist yet.
#   * Generates DJANGO_SECRET_KEY, the database password (written to both
#     DATABASE_PASSWORD and POSTGRES_PASSWORD) and WHATSAPP_WEBHOOK_VERIFY_TOKEN.
#   * Sets the domain and the frontend API/WebSocket URLs.
#   * Comments out ALLOWED_HOSTS / CORS_ALLOWED_ORIGINS / CSRF_TRUSTED_ORIGINS
#     so they are derived from OVII_DOMAIN.
#   * chmod 600 .env.
#
# Safe to re-run: a secret that already has a real value is NEVER replaced.
# (Changing DATABASE_PASSWORD after the database volume exists would lock the
# app out of its own database; use scripts/rotate-db-password.sh for that.)
# Integration credentials (WhatsApp, Paynow, EcoCash, SMTP) can't be
# generated; the script lists any that still need filling in.

set -euo pipefail

DOMAIN="${1:-oviira.com}"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$REPO_ROOT/.env"
EXAMPLE="$REPO_ROOT/.env.example"

if [[ ! "$DOMAIN" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]]; then
    echo "Error: '$DOMAIN' doesn't look like a domain (e.g. oviira.com)." >&2
    exit 1
fi

# URL-safe random string of the given length: [A-Za-z0-9_-] only, so it is
# safe in .env, in shell, in sed replacements and in PostgreSQL URLs.
rand() {
    local len="$1"
    if command -v python3 >/dev/null 2>&1; then
        python3 -c "import secrets,string; a=string.ascii_letters+string.digits+'-_'; print(''.join(secrets.choice(a) for _ in range($len)))"
    else
        # Fallback: openssl, mapped onto the same URL-safe alphabet.
        openssl rand -base64 $((len * 2)) | tr '+/' '-_' | tr -d '=\n' | cut -c1-"$len"
    fi
}

# Value of KEY in .env (empty if missing or commented out).
get_var() {
    grep -E "^$1=" "$ENV_FILE" | tail -n1 | cut -d= -f2- || true
}

# Set KEY=VALUE in .env, replacing an existing (or commented-out) line, else appending.
set_var() {
    local key="$1" value="$2"
    if grep -qE "^#? ?$key=" "$ENV_FILE"; then
        # Replace the first matching line only.
        awk -v k="$key" -v v="$value" '
            !done && $0 ~ "^#? ?" k "=" { print k "=" v; done=1; next } { print }
        ' "$ENV_FILE" > "$ENV_FILE.tmp" && cat "$ENV_FILE.tmp" > "$ENV_FILE" && rm -f "$ENV_FILE.tmp"
    else
        printf '%s=%s\n' "$key" "$value" >> "$ENV_FILE"
    fi
}

# Comment out KEY=... so the domain-derived default applies.
comment_var() {
    local key="$1"
    if grep -qE "^$key=" "$ENV_FILE"; then
        sed -i.bak -E "s|^($key=.*)$|# \1|" "$ENV_FILE" && rm -f "$ENV_FILE.bak"
        echo "  commented out $key (now derived from OVII_DOMAIN)"
    fi
}

# True if the value is empty or still an .env.example placeholder.
is_placeholder() {
    local v="$1"
    [[ -z "$v" || "$v" == your* || "$v" == *goes-here* || "$v" == changeme* ]]
}

# Generate KEY only if it isn't set to a real value yet.
ensure_secret() {
    local key="$1" len="$2" current
    current="$(get_var "$key")"
    if is_placeholder "$current"; then
        set_var "$key" "$(rand "$len")"
        echo "  generated $key"
    else
        echo "  kept existing $key"
    fi
}

umask 077
if [[ ! -f "$ENV_FILE" ]]; then
    cp "$EXAMPLE" "$ENV_FILE"
    echo "Created .env from .env.example"
else
    cp "$ENV_FILE" "$ENV_FILE.backup.$(date +%Y%m%d%H%M%S)"
    echo "Found existing .env (backed up to .env.backup.*)"
fi
chmod 600 "$ENV_FILE"

echo "Secrets:"
ensure_secret DJANGO_SECRET_KEY 64
ensure_secret WHATSAPP_WEBHOOK_VERIFY_TOKEN 40

# One database password, written to both variables so they always match.
db_pw="$(get_var DATABASE_PASSWORD)"
pg_pw="$(get_var POSTGRES_PASSWORD)"
if is_placeholder "$db_pw" && is_placeholder "$pg_pw"; then
    db_pw="$(rand 40)"
    echo "  generated database password"
elif is_placeholder "$db_pw"; then
    db_pw="$pg_pw"
    echo "  kept existing database password (from POSTGRES_PASSWORD)"
else
    echo "  kept existing database password"
fi
set_var DATABASE_PASSWORD "$db_pw"
set_var POSTGRES_PASSWORD "$db_pw"

echo "Database names:"
db_name="$(get_var DATABASE_NAME)"; db_name="${db_name:-ovii_db}"
db_user="$(get_var DATABASE_USER)"; db_user="${db_user:-ovii_user}"
set_var DATABASE_NAME "$db_name"
set_var DATABASE_USER "$db_user"
set_var DATABASE_HOST "db"
set_var POSTGRES_DB "$db_name"
set_var POSTGRES_USER "$db_user"
echo "  database $db_name, user $db_user (POSTGRES_* kept in sync)"

echo "Domain: $DOMAIN"
set_var OVII_DOMAIN "$DOMAIN"
set_var DJANGO_DEBUG "False"
set_var DJANGO_SECURE_SSL_REDIRECT "True"
set_var NEXT_PUBLIC_API_URL "https://api.$DOMAIN/api"
set_var NEXT_PUBLIC_WEBSOCKET_URL "wss://api.$DOMAIN/ws/wallet/"
set_var DEFAULT_FROM_EMAIL "noreply@$DOMAIN"
set_var SERVER_EMAIL "errors@$DOMAIN"
comment_var ALLOWED_HOSTS
comment_var CORS_ALLOWED_ORIGINS
comment_var CSRF_TRUSTED_ORIGINS
comment_var ECOCASH_WEBHOOK_URL
comment_var PAYNOW_RETURN_URL
comment_var PAYNOW_RESULT_URL

chmod 600 "$ENV_FILE"

# Credentials that only you can provide.
missing=()
for key in WHATSAPP_WABA_ID WHATSAPP_PHONE_NUMBER_ID WHATSAPP_ACCESS_TOKEN \
           EMAIL_HOST_USER EMAIL_HOST_PASSWORD \
           PAYNOW_INTEGRATION_ID PAYNOW_INTEGRATION_KEY \
           ECOCASH_API_KEY ECOCASH_API_SECRET SYSTEM_PAYOUT_WALLET_PHONE; do
    v="$(get_var "$key")"
    if is_placeholder "$v" || [[ "$v" == "+263771000000" ]]; then
        missing+=("$key")
    fi
done

echo
echo "Done: .env is ready for https://$DOMAIN and https://api.$DOMAIN"
if ((${#missing[@]})); then
    echo
    echo "Still to fill in (nano .env):"
    printf '  - %s\n' "${missing[@]}"
fi
echo
echo "WhatsApp webhook verify token (paste into Meta):"
echo "  $(get_var WHATSAPP_WEBHOOK_VERIFY_TOKEN)"
