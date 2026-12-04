# First deploy on oviira.com

| URL | Serves | Container |
|---|---|---|
| `https://oviira.com`, `https://www.oviira.com` | Next.js web app | `frontend:3000` |
| `https://api.oviira.com` | REST API, WebSockets (`/ws/`), Django admin (`/admin/`) | `backend:8000` |
| `http://<server-ip>:81` | Nginx Proxy Manager admin | `nginx-proxy-manager` |

All commands run on the server from the repository root.

---

## 1. DNS

Create these records at your DNS provider, all pointing to the server's public IP:

| Type | Name | Value |
|---|---|---|
| A | `@` (oviira.com) | `<server-ip>` |
| A | `www` | `<server-ip>` |
| A | `api` | `<server-ip>` |

Wait until they resolve before requesting SSL certificates:

```bash
dig +short oviira.com www.oviira.com api.oviira.com
```

Open ports 80 and 443 to the internet. Restrict port 81 (the proxy admin) to your own IP.

## 2. Code and `.env`

```bash
git clone https://github.com/morebnyemba/ovii.git && cd ovii
```

```bash
cp .env.example .env
```

Generate the secrets and paste them into `.env`:

```bash
python3 -c "import secrets; print('DJANGO_SECRET_KEY=' + secrets.token_urlsafe(64))"
```

```bash
python3 -c "import secrets; print('DB password: ' + secrets.token_urlsafe(32))"
```

```bash
python3 -c "import secrets; print('WHATSAPP_WEBHOOK_VERIFY_TOKEN=' + secrets.token_urlsafe(32))"
```

In `.env` make sure that:

- `DJANGO_DEBUG=False` and `DJANGO_SECURE_SSL_REDIRECT=True`
- `OVII_DOMAIN=oviira.com`
- **`ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` are not set** (or are commented out), so they default from `OVII_DOMAIN`. An old value such as `https://ovii.it.com` here will break login.
- `DATABASE_PASSWORD` and `POSTGRES_PASSWORD` are the **same** new password, and `DATABASE_NAME`/`USER` match `POSTGRES_DB`/`USER`
- `NEXT_PUBLIC_API_URL=https://api.oviira.com/api`
- `NEXT_PUBLIC_WEBSOCKET_URL=wss://api.oviira.com/ws/wallet/`
- WhatsApp, Paynow, EcoCash and SMTP credentials are filled in
- `AGENT_DEFAULT_COMMISSION_RATE` is set if agents without a tier should earn commission

Lock the file down:

```bash
chmod 600 .env
```

## 3. Build and start

```bash
docker compose build
```

```bash
docker compose up -d
```

```bash
docker compose ps
```

The backend runs migrations and `collectstatic` on startup. Watch it finish:

```bash
docker compose logs -f backend
```

Create the admin account:

```bash
docker compose exec backend python manage.py createsuperuser
```

## 4. Nginx Proxy Manager

Open `http://<server-ip>:81`. The first login is `admin@example.com` / `changeme`; change both immediately.

### Proxy host 1: web app

- **Domain names:** `oviira.com`, `www.oviira.com`
- **Scheme / host / port:** `http` / `frontend` / `3000`
- **Block common exploits:** on
- **SSL tab:** request a new Let's Encrypt certificate, then turn on **Force SSL**, **HTTP/2** and **HSTS**

### Proxy host 2: API

- **Domain names:** `api.oviira.com`
- **Scheme / host / port:** `http` / `backend` / `8000`
- **Websockets Support:** **ON**. Real-time balance and notification updates use `wss://api.oviira.com/ws/wallet/`.
- **Block common exploits:** on
- **SSL tab:** Let's Encrypt, **Force SSL**, **HTTP/2**, **HSTS**
- **Advanced tab**, paste:

```nginx
# KYC photos (up to 2 MB) and agent documents (up to 5 MB). The default 1 MB returns 413.
client_max_body_size 10M;

# Uploaded files (KYC documents, agent documents, profile pictures)
location /media/ {
    alias /data/media/;
}
```

Static files (`/static/`, used by the admin) are served by Django via WhiteNoise, so no extra rule is needed.

> **Privacy:** `/media/` currently makes uploaded KYC identity documents reachable by anyone who knows the file URL. Before onboarding real users, consider serving them only through an authenticated view, or leave the `/media/` block out and review documents in the Django admin on the server.

## 5. Verify

```bash
curl -sS https://api.oviira.com/api/health/
```

```bash
curl -sSI https://oviira.com | head -1
```

```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://api.oviira.com/api/wallets/me/
```

The last command should print `401`, which shows auth is enforced.

Then, in a browser:

1. `https://oviira.com` loads and you can register with a phone number (OTP arrives on WhatsApp).
2. `https://api.oviira.com/admin/` lets you log in. A CSRF error here means `CSRF_TRUSTED_ORIGINS` or the cookie domain is overridden in `.env`.
3. After logging in, DevTools → Network → WS shows `wss://api.oviira.com/ws/wallet/` connected (status 101).

## 6. External services

Point every integration at the new domain:

| Service | Setting | Value |
|---|---|---|
| Meta / WhatsApp | Webhook callback URL | `https://api.oviira.com/api/integrations/whatsapp/webhook/` |
| Meta / WhatsApp | Verify token | your `WHATSAPP_WEBHOOK_VERIFY_TOKEN` |
| Paynow | Result URL | `https://api.oviira.com/api/integrations/webhooks/paynow/` |
| Paynow | Return URL | `https://oviira.com/dashboard` |
| EcoCash | Callback URL | `https://api.oviira.com/api/integrations/webhooks/ecocash/` |

Sync and check the WhatsApp templates:

```bash
docker compose exec backend python manage.py sync_whatsapp_templates
```

```bash
docker compose exec backend python manage.py sync_whatsapp_templates --check-status
```

## 7. Business setup

In the admin at `https://api.oviira.com/admin/`:

- **Transaction charges:** create the fee tariffs (`transfer_customer`, `payment_customer`, `deposit_agent`, `withdrawal_customer`, …). On a fresh database there are none, so every transaction is free until you add them.
- **Agent tiers:** create tiers with commission rates and assign them to approved agents.
- **System payout user:** register the account whose phone number is `SYSTEM_PAYOUT_WALLET_PHONE` (required for EcoCash withdrawals).

## Notes

- HSTS is sent for one year, including subdomains, with `preload`. Every subdomain of oviira.com must serve HTTPS.
- `NEXT_PUBLIC_*` values are baked into the frontend at build time. After changing them, rebuild:

```bash
docker compose build --no-cache frontend && docker compose up -d frontend
```

- Back up the database before every deploy:

```bash
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > backup_$(date +%Y%m%d_%H%M).dump
```
