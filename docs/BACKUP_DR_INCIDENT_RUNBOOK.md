# Backup, Disaster Recovery & Incident Response Runbook

> **Scope:** Operational resilience, secrets rotation, break-glass recovery, and incident response procedures for Umang Sharma's portfolio and `/admin` console.

---

## 1. Backup Schedule

| Layer | Mechanism | Frequency | Retention | Encryption |
|---|---|---|---|---|
| **PostgreSQL (Neon)** | Neon Point-in-Time Recovery (PITR) | Continuous | Per Neon plan (7–30 days recommended) | AES-256 at rest |
| **PostgreSQL Logical Export** | `pg_dump --format=custom --no-owner` encrypted via `age` or `gpg` | Daily (automated off-site job) | 30 daily + 12 monthly | Recipient public key only on backup runner |
| **Object Storage (R2 / B2)** | Bucket versioning + scheduled cross-bucket sync | Daily incremental | 90 days soft-delete / versioned | Provider SSE-AES256 |
| **Source Code & Migrations** | Git repository + immutable commit history | Every merge | Permanent | Git provider access controls + branch protection |

> Never store unencrypted `.sql` dumps or secret keys inside the repository or local download folders.

---

## 2. Monthly Isolated Restore Test

At least once per month, test recovery end-to-end against an **isolated temporary Neon branch / local staging container**:

1. Create a fresh staging branch/DB (never overwrite production).
2. Restore the latest encrypted logical backup (`age -d` → `pg_restore --clean --if-exists --no-owner`).
3. Re-apply `prisma/sql/01_append_only_audit.sql` as `db_migrator` if needed.
4. Run row-count sanity checks across `users`, `projects`, `media_assets`, `inquiries`, and `audit_logs`.
5. Run `verifyAuditChain()` against restored `audit_logs` ordered by `(createdAt ASC, id ASC)` and confirm `{ valid: true }`.
6. Record test timestamp, restore duration (RTO), and latest restored timestamp (RPO), then **destroy** the temporary staging branch.

---

## 3. Migration Expand-and-Contract Rollback Procedure

Prefer **forward-only, backward-compatible** schema changes:

1. **Expand:** Add nullable new columns/tables first; deploy app writing both or reading safely.
2. **Backfill:** Populate data incrementally in a logged script.
3. **Switch:** Deploy app reading/writing the new column.
4. **Contract:** Drop legacy columns only in a later release after confirming rollback window has passed.

**If a bad deployment breaks runtime:**
- **Code rollback:** Instantly promote the previous healthy Vercel deployment.
- **Schema mismatch:** Because expand-phase migrations remain backward-compatible, old code runs safely against the expanded schema.
- **Data corruption:** Switch maintenance mode on, restore from Neon PITR / latest encrypted backup into a **new** branch, verify `verifyAuditChain()`, and repoint `DATABASE_URL` after approval.

---

## 4. 90-Day Secrets Rotation Table

| Secret | Rotation Cadence | Procedure | Impact |
|---|---|---|---|
| `BETTER_AUTH_SECRET` | 90 days (or immediately on suspected leak) | Generate 32+ bytes base64, update Vercel encrypted env, redeploy | Immediately invalidates all active signed session cookies |
| `TOTP_ENCRYPTION_KEY` | 90 days (or immediately on suspected leak) | Decrypt `users.totpSecretEnc` offline with old key, re-encrypt with new key inside a single transaction, update env & redeploy | Zero downtime if coordinated; otherwise re-enroll MFA |
| `IP_HASH_SALT` | 90 days | Generate 32+ bytes hex, update env & redeploy | Old `ipHash` values remain valid historical digests; new rate-limit buckets reset fresh |
| `app_rw` DB Password | 90 days | Create/rotate role password in Neon, update Vercel `DATABASE_URL`, redeploy | Brief reconnect (<5s) |
| `db_migrator` DB Password | 90 days | Rotate in Neon and update CI/operator secret manager | No runtime impact |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | 90 days | Issue new bucket-scoped key pair, update Vercel env, redeploy, verify upload/delete, then **revoke** old key | Zero downtime |
| Admin Password | 90 days (or immediately on suspicion) | Run `scripts/seed-admin.ts --reset-password` (revokes all sessions + logs `CRITICAL` audit event) | Global session logout |
| MFA Recovery Codes | After any use or 180 days | Regenerate via `/admin` → `SECURITY & SESSIONS` (requires step-up reauth) | Invalidates prior unused codes |

---

## 5. Break-Glass Admin Recovery Procedure

Use **only** if locked out of authenticator app and recovery codes are exhausted:

1. Verify operator identity and document reason in an incident note.
2. Connect via `DIRECT_URL` (`db_migrator`) from a trusted workstation.
3. Reset password using:
   ```bash
   ADMIN_EMAIL="<real-admin-email>" \
   ADMIN_PASSWORD="<new-14+-char-password>" \
   pnpm exec tsx scripts/seed-admin.ts --reset-password
   ```
   (Automatically clears `failedAttempts`/`lockedUntil`, revokes all active sessions, and writes a `CRITICAL` audit log.)
4. If TOTP device is lost and no recovery code remains, as `db_migrator` set `mfaEnabled = false, totpSecretEnc = NULL` for the single admin row, immediately log in at `/admin/login`, and complete `/admin/mfa-setup` to generate fresh TOTP + 10 recovery codes.
5. Confirm `audit_logs` hash chain remains `VALID` and rotate `BETTER_AUTH_SECRET` if compromise is suspected.

---

## 6. 4-Step Incident Response Playbook

### Phase 1 — Contain
- Rotate `BETTER_AUTH_SECRET` and revoke all active sessions (`UPDATE public.sessions SET "revokedAt" = now() WHERE "revokedAt" IS NULL;`).
- If DB credentials or R2 keys may be exposed, rotate them immediately in Neon / Cloudflare.
- Temporarily disable `/admin` writes or revert to a known-good Vercel deployment if active exploitation is suspected.

### Phase 2 — Assess
- Export `audit_logs` and run `verifyAuditChain()` to detect any tampering or unauthorized `HIGH`/`CRITICAL` actions.
- Inspect Vercel runtime logs, Neon query logs, and R2 access logs around the incident window using `ipHash`, timestamp, and `action`.
- Determine scope: credentials, personal data (`inquiries`), uploaded media, or code/infra.

### Phase 3 — Eradicate & Recover
- Patch root cause (code, dependency, IAM policy, or firewall rule) with a regression test.
- Rotate all affected secrets (see Section 4) and run `scripts/seed-admin.ts --reset-password`.
- Re-enroll TOTP MFA and regenerate 10 fresh recovery codes.
- Restore clean state from verified backups/PITR if integrity was impacted.
- Re-run full CI gates (`gitleaks`, `audit`, `tsc`, `lint`, `vitest`, `build`) before re-enabling traffic.

### Phase 4 — Post-Mortem
- Record timeline, root cause, blast radius, detection gap, and concrete preventive action items within 72 hours.
- Update automated tests, alerts, and this runbook to prevent recurrence.
- Complete any required notifications if third-party inquiry data was compromised.
