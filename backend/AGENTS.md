# SAVORA backend — AI and operator rules

These rules are binding for this API repository.

- Read `docs/DB_SAFETY.md` before any database work.
- Never use production credentials locally, in tests or in an AI prompt.
- Never run destructive database commands, restores or migrations against
  production. `sync-indexes`, `seed` and `admin:reset` refuse production unless
  both `ALLOW_PRODUCTION_DB_WRITE=true` and (for index sync)
  `ALLOW_PRODUCTION_DESTRUCTIVE=true` are set by a human after a verified backup.
- Development and tests use loopback or in-memory MongoDB only.
- Never log secrets, password-reset tokens, session cookies or full email bodies.
- Keep admin authorisation server-side (`requireAdmin`), prices server-side, and
  payment state decided only after signature and amount verification.
- Do not weaken tests or controls to make a check pass.
- Before committing: `npm test` and `npm run check`. Report anything that could
  not be verified.
