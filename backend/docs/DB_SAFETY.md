# Database safety — SAVORA

Production data is the one thing a code change cannot recreate. These rules apply
to every human and every AI tool working on this repository.

## Golden rules

1. **Development never points at production.** Local development uses
   `mongodb://127.0.0.1:27017/savora`. A remote database is refused outside
   `NODE_ENV=production` unless `ALLOW_REMOTE_DB=true` is set deliberately.
2. **Production credentials never live on a workstation.** They belong in the
   hosting dashboard (Render → Environment) and, for break-glass access, in the
   team's password manager. Never in `backend/.env`, never in a chat, never in
   an AI prompt, never in a screenshot.
3. **No destructive command against production without a verified backup and
   explicit human approval.** This includes `dropDatabase`, `deleteMany`,
   `syncIndexes`, migrations, and any restore.
4. **Backups live outside this repository** and are copied off-site.
5. **A restore is not complete until it has been verified** with
   `npm run db:verify` and the result is recorded at the bottom of this file.

## Environments

| Environment | `NODE_ENV` | Database | Stripe |
|---|---|---|---|
| Local | `development` | Loopback MongoDB | Empty keys (payments disabled) |
| Test | `test` | In-memory MongoDB (`mongodb-memory-server`) | Empty keys |
| Staging | `production` | Its **own** database, separate cluster or project | Test-mode keys only |
| Production | `production` | Production-only database | Live keys only at launch |

A hosting platform (Render, Vercel, Fly, Heroku) without `NODE_ENV` is treated as
**production** so secure cookies and secret checks are active by default. Setting
`NODE_ENV=development` on a host logs a warning because it disables those controls.

There is one `MONGODB_URI` per process. Staging and production are separated by
deployment configuration, not by code branches — give each its own database and
its own host environment.

## Script guards

| Command | Writes? | Guard |
|---|---|---|
| `npm run db:backup` | No | Reads `MONGODB_URI`; requires `SAVORA_BACKUP_DIR` outside the repo |
| `npm run db:restore` | Yes | Reads **only** `RESTORE_URI`; refuses `NODE_ENV=production`; requires `--yes`; database name must look like staging/restore/test (or `ALLOW_RESTORE_ANY_DB=true`); no `--drop` |
| `npm run db:verify` | No | Reads `RESTORE_URI`; staging-like database only |
| `npm run seed` | Yes | `assertSafeTarget`; production requires `ALLOW_PRODUCTION_DB_WRITE=true` |
| `npm run admin:reset` | Yes | Same, plus 12-character production password minimum |
| `npm run indexes:sync` | Yes, destructive | Requires both production flags; `syncIndexes()` can drop indexes |

`src/utils/dbTarget.js` prints only `host:port/database` — never credentials.

## Credentials

- Render → Environment holds `MONGODB_URI`, `JWT_ACCESS_SECRET`,
  `JWT_REFRESH_SECRET`, `IP_HASH_SALT`, `CLIENT_ORIGINS`, and Stripe keys.
- Keep a copy of the database password and JWT secrets in the password manager.
- Rotate any credential that has ever been pasted into a chat, committed, or
  shown in a screenshot.
- `.gitignore` excludes `.env` and every `.env.*` file except `.env.example`.

## Backups

1. Choose an encrypted directory **outside** this repository, for example an
   external volume synced to the team's backup provider.
2. Run:
   ```bash
   SAVORA_BACKUP_DIR="/path/outside/repo/savora-backups" npm run db:backup
   ```
   The script writes `savora-<database>-<timestamp>.archive.gz`, refuses an
   empty archive, and deletes partial files on failure.
3. Copy the archive off-site the same day.
4. Keep at least: 7 daily, 4 weekly, 3 monthly archives. Encrypt at rest and
   restrict access to the owners.
5. Enable the database provider's automated backups and point-in-time recovery
   where available, with a retention window that matches the schedule above.

## Restore drill (staging only)

Run this quarterly, and before any risky migration. Never against production.

1. Create a staging database and host environment with `NODE_ENV=production`
   and **no live Stripe keys**.
2. Take a fresh backup of production (read-only) with `npm run db:backup`.
3. From a workstation, with `NODE_ENV=development`:
   ```bash
   RESTORE_URI="mongodb://<staging-host>/savora_staging" \
   ALLOW_REMOTE_RESTORE=true \
   npm run db:restore -- --file="/path/savora-....archive.gz" --yes
   ```
4. Verify:
   ```bash
   RESTORE_URI="mongodb://<staging-host>/savora_staging" \
   ALLOW_REMOTE_RESTORE=true \
   npm run db:verify
   ```
5. Sign in to the staging app as the admin, open the menu, place a test order and
   check reservations. Do not enable live payments.
6. Record the date, archive, operator and result in the log below.

If the drill fails, fix the process before relying on a backup. A backup that has
never been restored is an assumption, not a backup.

## Production restore (break-glass)

A production restore is a human decision, never an AI action:

1. Stop writes (put the API in maintenance or scale it to zero).
2. Take a backup of the current production database first.
3. Use the database provider's console or `mongorestore` from a trusted machine,
   with the production URI supplied interactively — not stored in a file.
4. Verify with a read-only query, then re-enable the API.
5. Record the incident and the restore in the log.

`npm run db:restore` deliberately refuses production.

## Incident checklist

- Rotate database, JWT and Stripe credentials if exposure is suspected.
- Check API logs for unexpected admin actions and 401/403 spikes.
- Compare document counts against the last backup.
- Restore into staging first, verify, then decide about production.
- Write a short post-incident note: what happened, what was exposed, what changed.

## Restore verification log

| Date | Environment | Archive | Operator | Result |
|---|---|---|---|---|
| — | Staging | — | — | **Not yet performed — required before launch sign-off** |
