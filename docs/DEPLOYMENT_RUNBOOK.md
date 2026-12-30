# Deployment Runbook — Umang Sharma Portfolio & `/admin` Console

> **Scope:** Zero-Trust production deployment checklist using Neon PostgreSQL, Vercel, and Cloudflare R2 (or Backblaze B2). Never commit real credentials or run destructive migrations directly against production.

---

## 1. Provision Neon PostgreSQL Roles (Least Privilege)

1. Create a production Neon project (and a separate staging branch/project for pre-release testing).
2. Create **two** distinct database roles with strong, unique generated passwords:
   - `db_migrator`: DDL owner used **only** during migrations and `01_append_only_audit.sql`.
   - `app_rw`: Restricted runtime role used **only** by the deployed Next.js app (`DATABASE_URL`).
3. Confirm `app_rw` owns **no** objects in schema `public` and has **no** `SUPERUSER`, `CREATEDB`, or `CREATEROLE` flags.
4. Always enforce TLS (`sslmode=require`) on both `DATABASE_URL` and `DIRECT_URL`.

---

## 2. Apply Schema Migrations (`db_migrator` Only)

Run from a clean CI/operator shell with `DIRECT_URL` set to `db_migrator`:

```bash
pnpm install --frozen-lockfile
pnpm prisma generate
pnpm prisma migrate deploy
```

> Never run `prisma migrate dev`, `prisma db push --accept-data-loss`, or `prisma migrate reset` against production.

---

## 3. Apply Append-Only Audit Grants & Triggers

Execute [01_append_only_audit.sql](../prisma/sql/01_append_only_audit.sql) as `db_migrator`:

```bash
psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f prisma/sql/01_append_only_audit.sql
```

### Mandatory Post-Apply Verification (`app_rw`)

Connect as `app_rw` (`DATABASE_URL`) and confirm **every** mutating statement fails with PostgreSQL error `42501` (`insufficient_privilege`):

```sql
-- Must FAIL with 42501:
UPDATE public.audit_logs SET "riskLevel" = 'LOW' WHERE false;
DELETE FROM public.audit_logs WHERE false;
TRUNCATE TABLE public.audit_logs;
CREATE TABLE public.__should_fail (id int);

-- Must SUCCEED:
SELECT count(*) FROM public.audit_logs;
```

---

## 4. Provision the Single `ADMIN` Account (CLI Only)

Public sign-up is disabled (`disableSignUp: true`). Run once from a trusted operator terminal:

```bash
ADMIN_EMAIL="<real-admin-email>" \
ADMIN_PASSWORD="<14+-char-unique-password-from-password-manager>" \
pnpm exec tsx scripts/seed-admin.ts
```

Clear shell history / environment variables immediately after seeding.

---

## 5. Configure Encrypted Environment Variables (Vercel)

Generate secrets offline (`openssl rand -base64 32` / `openssl rand -hex 32`) and set them as **Encrypted** Production variables in Vercel (never commit `.env` files):

| Variable | Notes |
|---|---|
| `DATABASE_URL` | `app_rw` runtime pooler URL (`sslmode=require`) |
| `DIRECT_URL` | Leave unset on runtime if migrations run strictly from CI/operator host |
| `BETTER_AUTH_SECRET` | Random 32+ bytes base64 (rotates/invalidates all session cookies) |
| `BETTER_AUTH_URL` | Exact production HTTPS origin (e.g. `https://yourdomain.com`) |
| `TOTP_ENCRYPTION_KEY` | Random **exactly 32 bytes** base64 (AES-256-GCM key for `totpSecretEnc`) |
| `IP_HASH_SALT` | Random 32+ bytes hex for HMAC-SHA256 IP hashing |
| `STORAGE_PROVIDER` | `"r2"` for Vercel serverless (ephemeral disk must NOT use `"local"`) |
| `R2_ACCOUNT_ID` | Cloudflare R2 account ID |
| `R2_ACCESS_KEY_ID` | Scoped read/write/delete key for the single portfolio bucket |
| `R2_SECRET_ACCESS_KEY` | Corresponding secret key |
| `R2_BUCKET_NAME` | Dedicated private/public portfolio media bucket |
| `R2_PUBLIC_DOMAIN` | Optional HTTPS CDN origin (automatically validated in `src/proxy.ts` CSP) |
| `R2_ENDPOINT` | Optional custom S3-compatible endpoint (e.g., Backblaze B2) |

---

## 6. Post-Deployment Security Verification

1. **Verify security headers & per-request CSP nonce** on `/` and `/admin/login`:
   ```bash
   curl -sI https://<your-domain>/ | grep -iE 'content-security-policy|strict-transport-security|x-content-type-options|x-frame-options|referrer-policy|permissions-policy'
   ```
   Confirm two consecutive requests return **different** `'nonce-...'` values and `upgrade-insecure-requests;` is present in production.
2. **Confirm `/admin` is non-indexed and unlinked:**
   - Check `<meta name="robots" content="noindex, nofollow, nocache"/>` on `/admin/login`.
   - Confirm zero links to `/admin` appear on `/`.
3. **Complete initial TOTP MFA enrollment:**
   - Visit `/admin/login` → sign in → `/admin/mfa-setup`.
   - Scan QR (generated locally as data URL) with authenticator app.
   - Store all **10 recovery codes** offline in an encrypted password manager / vault.
4. **Verify negative access controls on live production:**
   - `GET /api/admin/health` unauthenticated → `401`.
   - `GET /api/admin/audit` unauthenticated → `401`.
   - `POST /api/inquiries` with cross-origin `Origin` header → `403`.
   - `GET /api/media/../secret` → `400`.
   - Open `/admin` → `AUDIT LOGS` → confirm **`HASH CHAIN: VALID`**.
5. **Configure monitoring & alerts:** Enable Vercel runtime log drains / error alerting for repeated `401`/`403`/`429`, `auth.account.locked`, `auth.recovery_code.used`, and `TAMPER DETECTED` audit states.
