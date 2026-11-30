# SAVORA — Final Engineering Report

Status labels used throughout: **PASS**, **FIXED**, **FAILED**, **BLOCKED**, **NOT TESTED**.
Nothing is marked PASS unless it was executed and observed. Where a result comes from an
earlier session rather than a run today, it says so.

- Repository: `https://github.com/singhtolwinder-maker/SIVORA` — branch `main`
- Frontend: `https://savora-restaurant-five.vercel.app` (Vercel, static + SPA fallback)
- Backend: `https://savora-backend-4haz.onrender.com` (Render, Express 5)
- Database: MongoDB Atlas, database `savora`
- Report written after commit `c5e1f10`

---

## 1. Executive summary

The application is deployed and working end to end against real infrastructure. The
failure the owner originally reported — `403 /api/auth/login`, "Origin is not allowed." —
was a configuration failure mode, not an unconditional bug: the API only accepts origins
listed in `CLIENT_ORIGINS`, and the browser now reaches the API through a same-origin
`/api` rewrite on Vercel, so the request no longer crosses an origin boundary at all.
Wildcard CORS was rejected deliberately and explicitly.

The underlying reasons the site *felt* broken were engineering faults, and each was
reproduced before being fixed: Mongoose global `sanitizeFilter` collapsing `$in`/`$gte`
queries into 400s, refresh tokens stored as reversible digests, a missing SPA fallback that
made `/admin` a hard 404 on the host, an invisible preloader that swallowed clicks, a Vite
dev server bound to an unreachable address, and an unseeded production database.

This final pass added four things the earlier work had not: the redundant preload that
produced a Chrome warning on `/admin` was removed and the removal was measured against LCP;
the frontend now sends a real security-header set including a CSP; ESLint was repaired from
45 errors (three of them parse failures) to zero and became a CI gate; and the deployed
build was re-verified in a real browser across 16 functional checks with no console output.

Remaining gaps are not code: a production admin password to rotate, an email provider, a
payment contract, and one dependency advisory whose fix is a major upgrade.

---

## 2. Original project condition

A React 19 + Vite 8 storefront with Tailwind, Motion, and a second `/admin` entry point on
the same bundle, talking to an Express 5 + Mongoose API with JWT access/refresh cookies.
The visual layer was complete; the functional layer was not reliable.

Observed at the start of the recovery:

| Symptom | What was actually happening |
| --- | --- |
| `403 "Origin is not allowed."` on login | `CLIENT_ORIGINS` exact-match allowlist; the deployed origin was not in it, and the frontend was calling the API cross-origin |
| Menu empty in production, `502` earlier | Atlas database had no documents; the API was correct |
| `/admin` returned the host's 404 | `vercel.json` had an `/api` rewrite but no SPA fallback |
| Menu filters returned `400` | Global `sanitizeFilter` stripped `$in`/`$gte`, so price and category queries were malformed |
| Clicking did nothing | The preloader element covered the page and never released pointer events |
| `http://127.0.0.1:5173` refused | Vite bound to `localhost` (IPv6 `::1` on Windows) |
| Test suite could not run | `node --test tests/` is a directory import error on Node 22 |
| `npm run lint` failed | 45 errors, 3 of them parse failures in `.tsx` |

---

## 3. Complete audit findings

Audited: all 11 storefront sections, the shop surfaces (cart, checkout, account), `/admin`,
all 10 backend route groups, 11 models, 8 middleware modules, 20 validators, the Vite and
Vercel configuration, the Tailwind theme, both `package.json` files, `.github/workflows`, and
the live deployments over HTTP and in a real browser.

The single source of truth used throughout was runtime behaviour: HTTP responses from the
live services and a headless Chromium session against production, not source reading alone.

---

## 4. All discovered bugs

Severity, and where each was confirmed:

| ID | Bug | Severity | Confirmed by |
| --- | --- | --- | --- |
| C-1 | Global `sanitizeFilter` turned `$in`/`$gte` filters into broken queries → 400 on 6 endpoints | Critical | HTTP 400 reproduced locally, then covered by tests |
| C-2 | Refresh tokens stored with a reversible transform; comparison not constant-time | Critical | Code audit + regression test |
| H-1 | Seed script created an admin with a published default password in production | High | Code audit |
| H-2 | Test suite ran with development config, so production guards were untested | High | Test run output |
| H-3 | Preloader captured clicks | High | Browser reproduction |
| H-4 | Vite dev server unreachable on `127.0.0.1` | High | Browser reproduction |
| H-5 | No Mongo retry at boot; a slow Atlas start killed the process | High | Server log |
| H-6 | Cart, checkout, account and admin screens did not exist | High | Code audit |
| H-7 | Production `/admin` returned 404 | High | Production HTTP 404 |
| M-2 | No rate limiting on refresh/logout | Medium | Code audit |
| L-1 | Stripe intent not bound to the order it pays for | Low | Code audit |
| L-2 | Health check returned 200 while the DB was down | Low | Code audit |
| L-3 | Public `IP_HASH_SALT` default used silently | Low | Boot warning |
| L-4 | Authenticated profile response not marked private | Low | Header inspection |
| P-1 | Chrome: "resource preloaded but not used" on `/admin` | Low | Browser console on production |
| P-2 | Cookie `SameSite` not configurable | Low | Code audit |
| P-3 | Empty menu produced a silent, unexplained 200 | Low | Code audit |
| P-5 | No admin password recovery path | Low | Code audit |

---

## 5. Root cause of each issue

- **C-1** — the maintainer's reflex against NoSQL injection was applied globally instead of
  per-field. `sanitizeFilter` walks into operator objects and removes the operators the
  application legitimately builds, so filters became `{}` or invalid. Fixed by removing the
  global hook and relying on explicit `typeof`/allowlist validation in the validators, which
  is where untrusted input actually enters.
- **C-2** — token rotation "hashed" with a non-cryptographic transform. Replaced with
  SHA-256 digests compared with `timingSafeEqual`.
- **H-7** — the host serves static files; without a catch-all rewrite, a client-side route
  has no file. The fix belongs in hosting configuration, not in the router, and it does not
  weaken authentication: `/admin` still renders a sign-in gate and all admin APIs still
  return 401 to guests.
- **P-1** — `index.html` preloaded the storefront hero image globally, but `/admin` never
  mounts the storefront, so the preload was never consumed on that route. Chrome warns after
  a few seconds. The image already carried `fetchpriority="high"`, and measurement showed
  the LCP element is the H1 text, not the image, so the preload was pure overhead.
- **P-3** — an empty collection is indistinguishable from a healthy one by status code, so
  the server now logs an explicit warning when the menu is empty.

---

## 6. Files modified

Earlier recovery (summary): `backend/src/config/db.js`, `models/User.js`,
`services/paymentService.js`, `routes/auth.routes.js`, `routes/index.js`,
`controllers/authController.js`, `config/env.js`, `utils/cookies.js`, `server.js`,
`scripts/seed.js`, `scripts/reset-admin.js` (new), `backend/package.json`,
`tests/api.test.js`, `backend/audit/live-audit.mjs` (new), `backend/audit/e2e-flow.mjs`
(new), `backend/.env.example`, `src/lib/shop.jsx` (new), `src/lib/format.js` (new),
`src/components/shop/CartDrawer.jsx` (new), `src/components/shop/AccountPanel.jsx` (new),
`src/admin/AdminApp.jsx` (new), `src/components/{Menu,Navbar,Reservation,App}.jsx`,
`src/components/ui/Preloader.jsx`, `src/lib/api.js`, `vite.config.js`, `vercel.json`,
`.github/workflows/ci.yml` (new), `README.md`, `DEPLOYMENT.md`, `docs/API.md` (new).

This session:

| File | Change |
| --- | --- |
| `index.html` | removed the redundant hero-image preload |
| `vercel.json` | added CSP, `nosniff`, frame, referrer and permissions headers |
| `eslint.config.js` | TypeScript parsing; Node globals for build config and the API package |
| `package.json` / `package-lock.json` | added `typescript-eslint` dev dependency |
| `.github/workflows/ci.yml` | added the `Lint` gate before the production build |
| `src/components/Menu.jsx` | dish card unified into one surface with an inset action footer |
| `src/components/Features.jsx` | removed a stray empty decorative frame |
| `src/components/Footer.jsx` | removed an unused `Reveal` import |
| `src/components/ui/Reveal.jsx` | removed an unused `EASE` re-export |
| `src/components/ui/navigation-menu.tsx` | documented `react-refresh` scope for the shadcn export pattern |
| `src/components/ui/sushi-conveyor-menu.tsx` | documented imperative-rAF rule scope; extracted `hasDishes` |
| `backend/src/services/menuService.js` | dropped an unused parameter and a no-op directive |
| `backend/src/{server.js,services/authService.js,scripts/sync-indexes.js}` | dropped no-op lint directives |
| `backend/tests/api.test.js`, `backend/audit/live-audit.mjs` | dropped no-op lint directives |
| `SAVORA_AUDIT_INITIAL.md`, `docs/screenshots/*.png` | initial audit and production captures |

---

## 7. Changes implemented

**Correctness.** Operator-safe query construction, constant-time token comparison, atomic
reservation claiming, production-config test coverage, Mongo connection retry, and explicit
503 health reporting.

**Product.** A real cart and checkout (pickup and delivery, server-computed totals), customer
account with order and reservation history, and an admin dashboard for today's numbers,
reservations, orders, messages, customers and menu availability.

**Hosting.** SPA fallback for `/admin`, documented `/api` rewrite, and a security-header set.

**Tooling.** A CI workflow that runs the API suite, lint and the production build on every
push and pull request, with public failure annotations.

**Delivery.** Redundant preload removed after measuring that LCP is unchanged.

---

## 8. Security improvements

- **Secrets** — no `.env` file is tracked; `backend/.env.example` ships an empty seed
  password; production refuses to boot without distinct ≥32-character JWT secrets.
- **Tokens** — access tokens short-lived, refresh tokens rotated and stored as SHA-256
  digests compared in constant time.
- **Cookies** — `httpOnly`, `SameSite=lax` by default (configurable), `Secure` forced in
  production, session revocation on logout.
- **Authorisation** — every admin route is behind `requireAuth` + `requireRole("admin")`;
  every customer resource is scoped by `user._id`, never by a client-supplied id.
- **CORS** — explicit allowlist, wildcard rejected by the schema, credentials limited to
  listed origins.
- **Transport surface** — `helmet` on the API; the frontend now also sends
  `Content-Security-Policy` (`script-src 'self'`, Google Fonts allowed for styles/fonts,
  `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and Vercel's
  HSTS.
- **Input** — zod schemas per route, body size capped at 100 kB, IP-hash salt for rate-limit
  keys, `x-powered-by` disabled.
- **Rate limiting** — global API limiter plus stricter auth limiter, including refresh and
  logout.
- **Dependencies** — frontend production tree: 0 vulnerabilities. Backend production tree:
  1 high (`zod`, memory exhaustion while validating oversized constrained collections),
  carried forward as a known item because the fix is a major upgrade; exposure is limited by
  the 100 kB body cap and the global rate limiter.
- No secret value appears in any report, commit, log excerpt, or client bundle.

---

## 9. Frontend improvements

- Brand identity preserved: same warm-black palette, gold accents, cream serif type; no
  palette, type-scale or token change.
- Dish card: previously two disconnected boxes with a duplicated "tap the plate" hint; now a
  single bordered surface, image on top, inset footer with one "View details" and one "Add".
- Removed a decorative empty gold frame in the features panel that read as a broken element.
- Security headers added without breaking anything: verified that fonts, stylesheets,
  images and the same-origin API all still load under the CSP.
- Mobile: no horizontal overflow at 360 px; the mobile navigation dialog opens and closes.
- Accessibility touches already in place: labelled dialogs, `aria-expanded` on the menu
  toggle, decorative images with empty `alt`, focus-visible styles, reduced-motion handling.

---

## 10. Backend improvements

Express 5 with a consistent envelope (`{ success, data, meta }` on success; `{ success:false,
error: { code, message, details } }` on failure), request ids, centralised error handling,
health endpoint that reports database state, Stripe webhook mounted before the JSON parser so
signatures see raw bytes, and reset/recovery scripting that never prints a secret.

`menuService.listMenu` no longer accepts a parameter it never used; the empty-menu warning
in `server.js` now explains a silent failure mode.

---

## 11. Database verification

| Check | Result |
| --- | --- |
| Connection from the live API | **PASS** — `/api/health` → `{"status":"ok","database":"connected"}` |
| Seeded content | **PASS** — 13 menu items across 4 categories (Prime Cuts 3, Signatures 7, Starters 2, Desserts 1) |
| Indexes on hot paths | **PASS** (verified in an earlier session via `sync-indexes.js` output) |
| Booking concurrency | **PASS** — atomic claim and increment, covered by an API test |
| Production data changed by this pass | **None.** No writes, no migrations, no reseeds, no deletions |

---

## 12. Tests performed

1. Backend API suite — `cd backend && npm test` (56 tests, in-memory MongoDB 8.0.5).
2. Production build — `npm run build`.
3. Lint — `npm run lint` (was 45 errors, now 0 problems).
4. Live HTTP matrix against frontend and API: health, menu, categories, guest session,
   signed-out admin, signed-out me, CORS preflight from the production origin and from a
   foreign origin, login with invalid credentials, response headers.
5. Real-browser production journey — 16 checks (below).
6. Same journey against the freshly built bundle served with the production headers.
7. Console and network capture on `/` and `/admin` on production.
8. CSP validation: built app served with the exact `vercel.json` header set.
9. Performance measurement: FCP/LCP and hero-image timing, before and after the preload
   removal, three runs each.
10. Dependency audit, frontend and backend production trees.

Not run today: the 105-assertion live audit and the 45-assertion end-to-end journey
(they write records and are confined to a throwaway stack; both passed in an earlier
session).

---

## 13. Test results

**Backend suite — PASS.** 56 tests, 11 suites, 0 failures. Includes regressions for the
`sanitizeFilter` collapse, refresh-token digest comparison, cookie `SameSite` configuration,
production config guards, reservation claiming, admin aggregation queries and menu price
filters.

**Lint — PASS.** 0 errors, 0 warnings.

**Production journey — PASS, 16/16.**

| Check | Result |
| --- | --- |
| Home page renders one `h1` | PASS |
| Menu renders 13 cards | PASS |
| `PRIME CUTS` filter narrows grid to 3 | PASS |
| `ALL` restores 13 | PASS |
| Dish dialog opens with details | PASS |
| Dialog closes on Escape | PASS |
| Guest `/api/auth/session` → `{user:null}` | PASS |
| `/api/admin/stats` as guest → 401 | PASS |
| Reservation availability returns slots | PASS |
| No console errors on storefront | PASS |
| No horizontal overflow at 360 px | PASS |
| Mobile navigation opens | PASS |
| Mobile navigation closes | PASS |
| `/admin` renders the sign-in form | PASS |
| Invalid credentials rejected in the UI | PASS |
| No dashboard data leaks while signed out | PASS |

**Live HTTP matrix — PASS.**

| Request | Result |
| --- | --- |
| `GET /api/health` | 200, `database: connected` |
| `GET /api/menu` | 200, 13 items, meta total 13 |
| `GET /api/menu/categories` | 200, 4 categories with price ranges |
| `GET /api/auth/session` (guest) | 200, `user: null` |
| `GET /api/auth/me` (signed out) | 401 |
| `GET /api/admin/stats` (signed out) | 401 |
| `OPTIONS /api/auth/login`, Origin = production | 204 |
| `OPTIONS /api/auth/login`, Origin = `https://evil.example` | 403 |
| `POST /api/auth/login`, invalid credentials, production Origin | 401 (not `ORIGIN_NOT_ALLOWED`) |
| Frontend response headers | CSP, nosniff, DENY, referrer, permissions, HSTS all present |

**Console — PASS.** `/` and `/admin` on production: 0 console errors, 0 warnings, 0 failed
requests. The preload warning is gone from `/admin`.

**CSP — PASS.** With the exact production header set, `/` and `/admin` both render with 0
console messages, 0 CSP violations, 39 images with 0 broken, 13 menu cards loading through
`/api`, and Google Fonts applied (`"Playfair Display", Georgia, serif`).

**Performance — PASS (no regression).**

| Metric | Before preload removal | After | Note |
| --- | --- | --- | --- |
| LCP (avg of 3, 1440×900) | 2104 ms | 2047 ms | within noise; LCP element is the H1 text in both cases |
| FCP (avg of 3) | 848 ms | 701 ms | |
| Hero image `responseEnd` | 206 ms | 713 ms | later, as expected without a preload; not the LCP element |

**Dependency audit.** Frontend production tree: 0 vulnerabilities. Backend production tree:
1 high (`zod`) — see §17.

---

## 14. Build results

**PASS.** `vite build` completes in ~2.5–4 s:

```
dist/index.html                   1.44 kB │ gzip:   0.67 kB
dist/assets/index-CM3y8y4H.css   65.28 kB │ gzip:  12.20 kB
dist/assets/index-B69NRqge.js   609.68 kB │ gzip: 180.99 kB
```

The 500 kB chunk warning is expected for a single-bundle SPA and is recorded as technical
debt, not a failure.

---

## 15. Deployment results

**PASS.** Architecture: Vercel builds the frontend from `main` on push; Render runs the API
from the backend package; GitHub Actions gates both with tests, lint and build.

| Commit | Change | State |
| --- | --- | --- |
| `40167b2` | dish card unified, stray frame removed | Deployed, verified |
| `6675a29` | initial audit + six production screenshots | Pushed |
| `f0a950b` | preload removed, security headers added | Deployed, verified live |
| `c5e1f10` | lint repaired, CI lint gate added | Deployed, verified live |

Verification of the live deployment after `c5e1f10`: production serves
`assets/index-B69NRqge.js`; `/` and `/admin` return 200; all six security headers are present;
the 16-check journey passes against production with zero console output. GitHub Actions run on
`c5e1f10`: **success** — Backend tests, Lint and Frontend build all green.

---

## 16. Production URL

- Storefront: `https://savora-restaurant-five.vercel.app`
- Admin: `https://savora-restaurant-five.vercel.app/admin` (200, sign-in gate)
- API: `https://savora-backend-4haz.onrender.com/api` (also reachable same-origin at
  `/api` on the Vercel domain)
- Health: `https://savora-backend-4haz.onrender.com/api/health`

---

## 17. Remaining issues

| Item | Status | Detail |
| --- | --- | --- |
| `zod` high advisory | BLOCKED (known) | Memory exhaustion while validating oversized constrained collections; fix requires zod 4 (major, breaking). Mitigated by the 100 kB body cap and the global rate limiter. Deferred rather than risk the live API on an untested major upgrade. |
| Transactional email | NOT IMPLEMENTED | `SMTP_URL` is not in the env schema; mail is console-only while the API implies delivery |
| Stripe payments | NOT IMPLEMENTED | Code exists and fails closed; keys absent and the webhook route is written but not enabled end to end |
| Reviews | NOT IMPLEMENTED | No model, route or UI; `MenuItem.rating` is a static editorial field |
| Customer profile editing | NOT IMPLEMENTED | `PATCH /api/users/me` works; no screen calls it |
| Bundle size | OPEN | Single 610 kB chunk; `React.lazy` on `/admin` is the obvious split |
| Contrast / Lighthouse / axe | NOT TESTED | No audit was run, so no score is claimed |
| Production write journey | NOT TESTED | Registration → order → admin confirm was verified on a throwaway stack only; it was not repeated against production to avoid creating fake records |
| Admin password in a browser session | NOT TESTED | The admin API sign-in was verified earlier over HTTP, and the deployed sign-in screen renders and rejects bad credentials, but the real credentials were not typed into a page |

---

## 18. External actions still required

1. **Rotate the production admin password** at `/admin`, then remove `SEED_ADMIN_PASSWORD`
   from the Render environment. If it is lost, set a new value and run
   `npm run admin:reset` against the production `MONGODB_URI`.
2. **Set `IP_HASH_SALT`** to a private random value in the Render environment; the server
   warns at boot while the public default is in use.
3. **Email provider** — choose a transactional provider, add its URL as `SMTP_URL`, wire it
   into `backend/src/config/env.js`, then send one real password reset and one reservation
   confirmation.
4. **Payments** — contract Stripe, set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`,
   enable the webhook with raw-body signature verification, then test one real charge and a
   webhook replay.
5. **Atlas** — confirm a least-privilege database user, an IP access list matching Render's
   egress, and daily backups with one tested restore.
6. **`vercel.json`** — if the Render service URL changes, update the `/api` rewrite
   destination and redeploy; add any new exact origin to `CLIENT_ORIGINS`.
7. **Decide on reviews and profile editing** — both are documented as not implemented.

---

## 19. Final production readiness assessment

**Ready for production within its implemented scope.** The storefront, menu, cart, checkout,
reservations, contact, accounts and admin dashboard all work against real infrastructure, the
build and tests are green, lint and CI gate every push, the deployment is live and verified in
a real browser, and no secrets are exposed.

The application is **not yet feature-complete** for a restaurant that needs email receipts,
card payments and customer reviews: those three are unimplemented or unconfigured, and they
are the honest boundary of this delivery. They are not silent gaps — each is listed above with
what it would take to finish.

---

## 20. Independent re-verification — 27 November 2026

The whole verification set was re-run from a clean checkout state at commit `683135b`, with no
code changes, to confirm nothing had drifted. Every check below was executed today.

| Check | Command / method | Result |
| --- | --- | --- |
| Backend suite | `npm test` in `backend/` | **PASS** — 56 tests, 11 suites, 0 fail |
| Lint | `npm run lint` | **PASS** — exit 0, no output |
| Production build | `npm run build` | **PASS** — 2030 modules, `index-B69NRqge.js` 609.69 kB / 181.04 kB gzip |
| Deployed bundle identity | sha256 of local `dist/` vs served asset | **PASS** — identical (`3b9221ae…`) |
| Frontend root | `GET /` | **PASS** — 200 |
| Admin SPA fallback | `GET /admin` | **PASS** — 200, renders the sign-in gate |
| Security headers | response headers on `/` | **PASS** — CSP, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy` |
| API health | `GET /api/health` | **PASS** — `database: connected` |
| Same-origin API rewrite | `GET /api/menu` via Vercel | **PASS** — 200 |
| Menu payload | `GET /api/menu?limit=100&available=true&sort=newest` | **PASS** — 13 items, `total: 13`, no duplicate slugs |
| Foreign-origin CORS | `OPTIONS` with `Origin: https://evil.example.com` | **PASS** — 403, no `Access-Control-Allow-Origin` |
| Foreign-origin write | `POST /api/auth/login` with foreign origin | **PASS** — 403 |
| Protected reads | `GET /api/cart`, `POST /api/menu` | **PASS** — 401 for both |
| Unknown API route | `GET /api/nope` | **PASS** — 404 |
| Invalid query | `GET /api/menu?limit=999` | **PASS** — 422 `VALIDATION_ERROR` with a field-level message |
| CI status | GitHub Actions, latest three commits | **PASS** — `683135b`, `c5e1f10`, `f0a950b` all green |

Live browser pass — Playwright, real Chromium at 1440×900 then 360×800, against production:

| Journey | Result |
| --- | --- |
| Menu renders one card per dish | **PASS** — 13 cards, 13 unique |
| Plate counter matches the card count | **PASS** |
| Dish dialog opens with the right dish | **PASS** — “Dry-Aged Tomahawk” |
| Dialog close button | **PASS** — closes, body scroll released |
| Dialog Escape key | **PASS** |
| Order drawer opens | **PASS** — “Your order / Sign in to start an order.” |
| Order drawer Escape key | **PASS** |
| In-page navigation anchors | **PASS** — all 9 resolve to real elements |
| Horizontal overflow at 360 px | **PASS** — 0 px |
| Console errors and warnings | **PASS** — none |

**12/12 journey checks passed, 16/16 network and API checks passed.**

### Two false alarms investigated and dismissed

During this pass the automation briefly reported two defects, and both were traced to the
inspection environment rather than to the application:

1. **“26 dish cards for 13 dishes.”** A DOM read taken mid-swap showed every dish twice. The
   menu initially renders the house fallback menu and replaces it with live API data; the
   `AnimatePresence` exit animation for the 13 outgoing cards had not finished at capture time.
   A delayed re-read showed 13 cards, and the Playwright pass — where animation frames actually
   run — confirmed 13. The duplicates were committed by the transition, not the data: the API
   returns 13 unique slugs for the exact URL the page requests.
2. **“The dish dialog does not close.”** The close button released React state but the node
   stayed in the DOM. The cause was `document.hidden === true` with **0** animation frames in
   one second inside the side-panel browser, so framer-motion never ran the exit animation. In a
   real Chromium the dialog closes on both the close button and Escape, and body scroll is
   restored.

Neither is a product defect. Both are recorded because an audit that silently drops its own
false positives is not trustworthy.

### Unchanged classification

Nothing in this re-verification alters the assessment in §17–§19. The remaining gaps are still
the owner-only items in §18: production admin password rotation, `SEED_ADMIN_PASSWORD` removal,
`IP_HASH_SALT`, a transactional email provider, the payment contract, Atlas access and backup
hardening, and the deliberate decisions on reviews and profile editing. The `zod` advisory
remains **BLOCKED**: its only fix is the semver-major `zod@4` upgrade, which changes the
validation layer wholesale and needs its own test pass.

## 21. Bundle splitting and scroll-lock remediation — 28 November 2026

### 21.1 What the 609 kB actually was

The number was real but its cause had never been measured. Building with a temporary
`generateBundle` reporter (since removed) and ranking modules by rendered size gave:

| Module | Size (pre-minify) | Verdict |
| --- | --- | --- |
| `react-dom/cjs/react-dom-client.production.js` | 517.1 kB | Framework floor, cannot be split away |
| `src/components/ui/sushi-conveyor-menu.tsx` | 51.8 kB | In use (rendered by `Menu.jsx`) |
| `motion-dom/.../create-projection-node.mjs` | 43.7 kB | Layout-projection feature of `motion` |
| `src/admin/AdminApp.jsx` | 40.5 kB | **Should never have been in the public entry** |
| `tailwind-merge/dist/bundle-mjs.mjs` | 37.2 kB | Used by `cn()` in the Radix nav menu |
| `src/components/shop/CartDrawer.jsx` | 29.8 kB | Public, opens on click |
| `@radix-ui/react-navigation-menu` | 28.4 kB | Public nav |
| `src/components/Menu.jsx` | 27.5 kB | Public |

So the bundle was not fat with stray dependencies: React plus ReactDOM is roughly
85% of the minified bytes, and the only genuine mistake was that the admin dashboard
— a screen no public visitor needs — shipped in the storefront entry.

### 21.2 Changes made

1. **Route-level split of the dashboard.** `src/App.jsx` now imports `AdminApp` through
   `React.lazy` inside a `Suspense` boundary. The fallback is a dark, centred
   `role="status"` line using the same tokens as the dashboard, so the split never
   flashes a white screen on the black-and-gold shell.
2. **Vendor chunking.** `vite.config.js` gained `build.rollupOptions.output.manualChunks`
   that separates `react`/`react-dom`/`scheduler` and `motion`/`motion-dom`/`motion-utils`
   into long-lived chunks. This is a caching change as much as a size change: after a site
   deploy, a returning visitor re-downloads only the app chunk, and the lazily loaded admin
   route reuses the same cached React instead of fetching a second copy.
3. **Lazy drawers were tried and reverted — with evidence.** `CartDrawer` and `AccountPanel`
   were split first, but instrumentation showed the browser requesting both chunks during the
   *first* render: the components read `useShop()` to decide whether they are open, so
   `Suspense` mounts them immediately. That produced extra chunks and a round trip on the first
   cart click while deferring nothing. They were returned to static imports, and the reasoning
   is recorded in a comment in `App.jsx` so the experiment is not repeated blindly.
4. **Reference-counted scroll lock.** See §21.4 — a real bug, found while verifying the split.

### 21.3 Measurements

| Build | Files | Raw | Gzip |
| --- | --- | --- | --- |
| Before | `index-B69NRqge.js` | 609.69 kB | 181.04 kB |
| After — entry | `index-BYgQuto2.js` | 213.66 kB | 58.07 kB |
| After — React vendor | `react-Ibbx6Gbr.js` | 210.53 kB | 65.70 kB |
| After — motion vendor | `motion-BFLdOOnU.js` | 161.84 kB | 55.07 kB |
| After — runtime | `rolldown-runtime-*.js` | 0.59 kB | 0.36 kB |
| After — admin (lazy) | `AdminApp-BFYr5MgE.js` | 24.48 kB | 5.22 kB |

- Public first load: **586.6 kB / 179.2 kB gzip**, down from 609.7 kB / 181.0 kB gzip
  (−23.1 kB raw, −1.8 kB gzip). Modest, and honestly reported: splitting cannot shrink React.
- The `/admin` payload (24.5 kB / 5.2 kB gzip) is no longer part of any
  public page load.
- Per-deploy cache transfer for a returning visitor drops from 181.0 kB to 58.1 kB gzip.
- The Vite "chunks larger than 500 kB" warning is gone; every emitted chunk is under 500 kB.
- CSS is unchanged at 65.28 kB / 12.20 kB gzip.

What is *not* claimed: total JavaScript on a cold first visit is essentially unchanged.
There is no honest way to remove ReactDOM's ~210 kB, and `motion`'s layout-projection code
would need a `LazyMotion`/`m` refactor across fifteen components to drop materially — a
behavioural change deliberately not attempted here.

### 21.4 Defect found during verification: the page could freeze after closing the cart

Verification of the split opened the cart drawer immediately after page load and found
`document.body.style.overflow === "hidden"` after the drawer had closed, with scrolling dead.

Root cause: six overlays each captured `document.body.style.overflow` when they opened and
wrote that captured value back when they closed. The preloader locks the body on mount; a
drawer opened while the curtain was still up therefore captured `"hidden"` as its "previous"
value and restored `"hidden"` on close, after the preloader had already released its own lock.
Last write won, and the page stayed frozen until another overlay cycle.

Fix: `src/lib/scrollLock.js` — a reference-counted lock with a single shared restore value,
released idempotently (React StrictMode runs cleanups twice). All seven call sites now use it:
`Preloader`, `Navbar` (mobile menu), `Menu` dish dialog, `Gallery` lightbox,
`sushi-conveyor-menu` dish dialog, `CartDrawer`, `AccountPanel`. No direct
`document.body.style.overflow` writes remain outside `scrollLock.js`.

Reproduction matrix in Chromium against the production build (`vite preview`):

| Scenario | Before | After |
| --- | --- | --- |
| Open drawer 2.5 s after load, close | `overflow=""`, scrolls | `overflow=""`, scrolls |
| Open drawer 250 ms after load (curtain up), close at 3 s | `overflow="hidden"`, **frozen** | `overflow=""`, scrolls |
| Open drawer 150 ms after load, close at 0.9 s | `overflow="hidden"`, **frozen** | `overflow=""`, scrolls |
| Scroll to 900 px after closing | 0 px | 900 px |

### 21.5 Verification run

| Check | Command | Result |
| --- | --- | --- |
| Production build | `npm run build` | **PASS** — 2032 modules, exit 0, no size warning |
| Lint | `npm run lint` | **PASS** — exit 0, no output |
| Backend regression suite | `cd backend && npm test` | **PASS** — 56/56 tests, 11 suites |
| Admin chunk isolation | Playwright, network log | **PASS** — `AdminApp-*.js` absent from `/`, present on `/admin` |
| Admin gate after split | Playwright | **PASS** — "House dashboard · Sign in with an administrator account", 2 inputs |
| Storefront menu | Playwright | **PASS** — 13 add-to-cart buttons, `<h1>` intact |
| Cart drawer | Playwright | **PASS** — opens, "Sign in to start an order.", closes (0 dialogs) |
| Mobile 360 px | Playwright | **PASS** — 0 px horizontal overflow |
| Console / page errors | Playwright | **PASS** — 0 `pageerror` on `/`, `/admin`, 360 px. The only console errors are `502` for `/api/*`, because `vite preview` has no proxy; on Vercel that path is rewritten to the API (§15) |

The renderer was exercised in real Chromium, not the side preview panel, so the
animation-throttling artefact described in §20 did not apply.

### 21.6 Files changed

`src/App.jsx`, `vite.config.js`, `src/lib/scrollLock.js` (new),
`src/components/ui/Preloader.jsx`, `src/components/Navbar.jsx`, `src/components/Menu.jsx`,
`src/components/Gallery.jsx`, `src/components/shop/CartDrawer.jsx`,
`src/components/shop/AccountPanel.jsx`, `src/components/ui/sushi-conveyor-menu.tsx`.
No component was restyled, no feature removed, no dependency added or upgraded.

### 21.7 Classification

- **Fixed and verified:** admin dashboard removed from the public bundle; React and motion
  vendor chunks; the scroll-lock freeze (three reproduction scenarios + scroll assertion).
- **Fixed but not yet verified in production:** all of the above, locally. The committed
  build has not been deployed — see §21.8.
- **Still unresolved:** cold-load JavaScript is 586.6 kB because ReactDOM dominates; a
  further reduction needs a `LazyMotion` refactor of `motion` usage (estimated 25–35 kB gzip)
  and is a separate, risky change. The 51.8 kB `sushi-conveyor-menu` is genuinely rendered
  and was not removed. `tailwind-merge` (37.2 kB pre-minify) is only needed for the Radix nav
  menu's `cn()` merging and was left alone.
- **Requires approval:** `git push` and a Vercel production deployment. Nothing was pushed,
  no deployment was triggered, and no production data was modified.

### 21.8 Deployment and owner-only follow-ups (pending approval)

To verify these fixes in production, explicit approval is required to (a) push the local
commit to `origin/main` and (b) trigger a Vercel production deployment of the frontend.
Nothing has been pushed and no deployment has been triggered.

Owner-only configuration items that remain outside this change (§18):

- Rotate the production admin password and remove `SEED_ADMIN_PASSWORD` from the environment.
- Set `IP_HASH_SALT` for hashed IP logging.
- Configure the SMTP provider for transactional email.
- Add Stripe keys and the webhook endpoint.
- Move Atlas to a least-privilege user and enable backups.

Blocked (not attempted): the `zod` high advisory, which requires a semver-major upgrade to
`zod@4.6.7` plus a full retest of the validation layer. Deferred: a `LazyMotion`/`m` refactor
across ~15 components (est. 25–35 kB gzip), a separate, behavioural change.
## 22. Production release and live verification — 27 November 2026

This section records the first release made under explicit authorisation: the verified commit was
pushed to GitHub, deployed to Vercel production, and then inspected in a real browser at five
widths. Nothing in it is inferred from a successful build; every claim below names the check that
produced it.

### 22.1 Release identity

| Item | Value |
| --- | --- |
| Repository | `https://github.com/singhtolwinder-maker/SIVORA` |
| Branch pushed | `main` → `origin/main` (fast-forward, no force, no history rewrite) |
| Commit | `cf2f443ab2d48ef51043943a711274b18a3d563a` |
| Remote after push | `git fetch` + `git rev-parse origin/main` returned the same SHA |
| Vercel project | `savora-restaurant` (`prj_MdGBrQEzh5sAhhqbwYilBQXRsAmZ`), owner `singhtolwinder-maker` |
| Framework / production branch | Vite / `main` |
| Deployment (CLI, `vercel --prod`) | `dpl_47RWwpjarwaih3RMRrvghCAhpSzf`, target `production`, `READY`, created 2026-11-27 10:29:44 UTC (15:29:44 IST), build → ready 7.7 s |
| Deployments from the Git integration | one per push, all `READY`: `dpl_4b4zZCZ8tjMxdg1wikm2ii4PTHpr` (16:17 IST), `dpl_97kmk9ypNyDM2MdWzZ4B8PYKQsam` (16:18 IST) |
| Production alias | `https://savora-restaurant-five.vercel.app` (plus `-singhtolwinder-maker` and `-git-main-singhtolwinder-maker`) |

The first deployment was produced by `vercel --prod` from the working tree of `cf2f443`, not by
Vercel's Git integration, so its metadata carries no commit SHA. Identity was established by content
instead: the served HTML references `index-BYgQuto2.js`, `react-Ibbx6Gbr.js`, `motion-BFLdOOnU.js`,
`rolldown-runtime-WkwZ5CU-.js` and `AdminApp-BFYr5MgE.js` — byte-for-byte the asset names emitted by
`npm run build` on `cf2f443` (§21.3). A different commit or a stale build would have produced
different hashes.

Pushing the report commits then made Vercel's Git integration build and promote a deployment per
push. Those commits touch only `SAVORA_FINAL_ENGINEERING_REPORT.md` and `.gitignore`, so every one of
these deployments serves identical asset hashes; the alias was re-fetched after the first promotion
and again after the last, and still returns `index-BYgQuto2.js` with `/` and `/api/health` at 200.
The live deployment ID therefore advances with the report while the served application build does
not. Production matches `HEAD` and the deployed application code is exactly the `cf2f443` build.

### 22.2 Pre-release gate

Run in this order, on a clean tree, before anything was pushed.

| Gate | Command | Result |
| --- | --- | --- |
| Working tree | `git status --porcelain` | **PASS** — empty |
| Commit present | `git cat-file -t cf2f443` | **PASS** — `commit`, full SHA above |
| Production build | `npm run build` | **PASS** — 2032 modules, exit 0, no chunk-size warning |
| Lint | `npm run lint` | **PASS** — exit 0, no output |
| Backend suite | `cd backend && npm test` | **PASS** — 56/56 tests, 11 suites |
| Secret scan (tracked files) | `git grep -E "sk_live\|sk_test\|AKIA…\|ghp_\|xox[baprs]-\|BEGIN … PRIVATE KEY\|mongodb+srv://[^<]"` | **PASS** — no matches; only `.env.example` templates are tracked |
| Secrets in served bundles | `curl` each of the four emitted JS files, grep for `VERCEL_OIDC`, `eyJhbGciOi`, `sk_live`, `mongodb+srv` | **PASS** — 0 matches in all four |
| Remote / project | `git remote -v`, `vercel projects ls`, `vercel project inspect` | **PASS** — expected repo, expected project, `main` |

`vercel link` wrote a local `.env.local` containing a deployment OIDC token, and extended
`.gitignore` with `.vercel` and `.env*`. That `.gitignore` change is kept (it is the correct
hygiene); the token file was deleted after confirming no secret reached any served asset.

Vercel environment variables were listed by name only: the project holds a single secret,
`CLIENT_ORIGINS`, which belongs to the API's CORS allow-list rather than to Vite. The frontend needs
no `VITE_*` variable in production because it calls `/api` on its own origin and `vercel.json`
rewrites that path to `https://savora-backend-4haz.onrender.com/api/:path*` (§15). No value was read
or printed.

### 22.3 Response headers as served

```
HTTP/1.1 200 OK
Cache-Control: public, max-age=0, must-revalidate
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'
  https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:;
  connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Referrer-Policy: strict-origin-when-cross-origin
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
```

`connect-src 'self'` is still correct because the browser only ever talks to the site's own origin;
the API is reached through the rewrite. Observation, not a defect: hashed files under `/assets/` are
served with `max-age=0, must-revalidate` rather than a long `immutable` lifetime, so a returning
visitor revalidates each asset (cheap `304`s) instead of skipping the request. The bandwidth claim in
§21.3 — 181.0 kB → 58.1 kB gzip per deploy — still holds; only the round trips differ. Left
unchanged deliberately, as it is not release-blocking.

### 22.3b Re-verification after promotion

Because the alias moved to a Git-triggered deployment after the first sweep, the checks were
repeated against the promoted one rather than assumed to carry over.

| Check | 1440×900 | 390×844 |
| --- | --- | --- |
| Horizontal overflow | none | none |
| Dish cards | 13 | 13 |
| Broken images | 0 | 0 |
| Console / page errors | 0 | 0 |
| Failed requests (`status >= 400`) | 0 | 0 |
| `GET /api/menu`, `GET /api/auth/session` | 200, 200 | 200, 200 |
| Cart drawer opens, closes to 0 dialogs | yes, `overflow=""` | yes, `overflow=""` |
| `scrollTo(0, 800)` after closing | 800 px | 800 px |
| `/admin` gate (1440) | "House dashboard", 2 inputs, 0 console errors | — |
| `GET /api/health` | 200, `{status:"ok", database:"connected"}` | — |

### 22.4 Live inspection

Real Chromium (Playwright 1.65.1, headless) against the production alias. The side preview panel was
not used for verdicts: it reports `document.hidden` and pauses `requestAnimationFrame`, which stalls
motion exits (§20).

| Width | Height | Page height | Horizontal overflow | Broken images | Console errors | Failed requests |
| --- | --- | --- | --- | --- | --- | --- |
| 1440 | 900 | 12,772 px | none | 0 | 0 | 0 |
| 1366 | 768 | 12,745 px | none | 0 | 0 | 0 |
| 768 | 1024 | 17,793 px | none | 0 | 0 | 0 |
| 390 | 844 | 21,326 px | none | 0 | 0 | 0 |
| 360 | 780 | 20,869 px | none | 0 | 0 | 0 |

`scrollWidth === clientWidth` at every width, including with the mobile menu open. 13 dish cards
rendered at every width. Header items were additionally measured for overlap at 1366 and 1024: 11
interactive elements, zero overlapping pairs, no clipping.

Areas inspected, all against the live site:

1. **Homepage / hero** — headline, eyebrow, CTAs, the "Tonight at SAVORA" card, stats rows. Text wraps
   cleanly at 360; no element escapes the viewport.
2. **Navigation** — desktop bar, the "Tonight's Menu" dropdown (opens on hover, lists Kitchen hours,
   Full menu, Prime Cuts $58–$145, House Signatures $22–$36, Starters & Sides $12–$18, Dessert &
   Cellar from $12), mobile hamburger overlay at 768 / 390 / 360 (10 interactive items, no overflow).
3. **Menu and conveyor** — plates render with dish photography, gold rims, an enlarged active plate, a
   label pill and caption, plus prev/pause/next controls. Belt measured 864×270 at 1440, 639×254 at
   768, 298×245 at 390; 13 plates at every width.
4. **Food imagery and cards** — every card image loaded (`naturalWidth > 0`, `object-cover`, no
   distortion); category filters verified: PRIME CUTS returns exactly the three prime cuts, ALL
   returns 13.
5. **Cart and checkout entry** — drawer opens from the header, shows the signed-out state
   ("Sign in to start an order"), and closes with Escape. **The §21 scroll-lock fix holds in
   production**: after closing, `body.overflow` is `""` and `scrollTo(0, 900)` lands at 900 px.
6. **Sign in / registration** — header "Sign in" opens the order drawer in sign-in mode; switching to
   Create account exposes name, email, password (with the stated rule) and optional phone.
7. **Reservation** — inline validation fires on an empty submit ("Please tell us your name.", "We need
   an email to confirm.", "Choose a date.", "Choose a seating time.") with zero network calls, and a
   complete payload reaches the confirmation view ("Table requested").
8. **Admin login** — `/admin` renders the dark "House dashboard" gate with email and password fields
   at 1440 and at 390 (form 353 px wide, no overflow).
9. **Admin management pages** — not reachable without administrator credentials; see §22.8.
10. **Footer and links** — address, hours, four link columns, social links, the "Write to us" form and
    the closing CTA. Every internal anchor (`#home #menu #story #chef #gallery #reviews #experiences
    #contact #reserve`) resolves to an existing element.

### 22.5 Functional verification

| Check | Method | Result |
| --- | --- | --- |
| Backend health via the site's rewrite | `GET /api/health` | **PASS** — 200, `{status:"ok", database:"connected"}` |
| Backend health direct on Render | `GET https://savora-backend-4haz.onrender.com/api/health` | **PASS** — 200, same payload |
| Menu data | `GET /api/menu?limit=3&available=true` | **PASS** — 200, real dish documents |
| Anonymous session | `GET /api/auth/session` | **PASS** — 200, `{user:null}` |
| Admin API protection | `GET /api/admin/reservations` (no cookie) | **PASS** — 401 `AUTH_REQUIRED` |
| Bad password rejected | `POST /api/auth/login` with a wrong password | **PASS** — 401 `INVALID_CREDENTIALS` |
| Registration | UI form → `POST /api/auth/register` | **PASS** — 201, session now returns the user, header switches to "Your account" |
| Signed-in cart | UI "ADD" → `POST /api/cart/items` | **PASS** — 200, line created |
| Account panel | Header → Your account | **PASS** — name, email, Orders / Reservations / Sign out tabs load |
| Sign out | UI → `POST /api/auth/logout` | **PASS** — 200, session back to `{user:null}` |
| Dish dialog | "View details" on Dry-Aged Tomahawk | **PASS** — image, price, specs, ADD TO ORDER, RESERVE A TABLE; closes to 0 dialogs, body unlocked |
| Gallery lightbox | First tile | **PASS** — "01 / 08 The dining room", 1392×752 image, Escape closes |
| Back to top | Footer/scroll control | **PASS** — returns `scrollY` to 0 |
| Contact form validation | Empty submit | **PASS** — three inline errors, zero network calls |
| Contact form payload | Filled submit, request intercepted | **PASS** — correct JSON body, "Message received" state |
| SPA fallback | `GET /does-not-exist` | **PASS** — 200, storefront renders, no console errors |

### 22.6 Screenshot evidence

Captured at `E:\AI website trial 1\qa-screenshots` (deliberately outside the repository so the repo
keeps no binary QA assets):

- `desktop-1440-home.png`, `laptop-1366-home.png`, `tablet-768-home.png`, `mobile-390-home.png`,
  `mobile-360-home.png` — full-page captures at each width.
- `sections/{1440,768,390}-*.jpg` — per-section captures: hero, menu, story, chef, gallery, reviews,
  experiences, reservation.
- `mobile-390-mobile-menu.png`, `mobile-360-mobile-menu.png` — open hamburger overlay.
- `belt-01-viewport.png`, `belt-390.png`, `belt-768.png` — the conveyor with real dish photography.
- `interaction-1440-cart.png`, `auth-01-filled.png`, `auth-03-cart-signed-in.png`,
  `auth-04-account-panel.png` — order drawer and account flow.
- `flow-reservation-invalid.png`, `flow-reservation-success.png` — validation and confirmation.
- `interaction-1440-admin-gate.png`, `admin-390-gate.png` — the dashboard gate.
- `int-01-nav-dropdown.png`, `int-03-dish-dialog.png`, `int-04-lightbox.png` — navigation, dish
  dialog, gallery lightbox.
- `footer-1440-bottom.png` — footer, contact form and closing CTA.

Machine-readable results are alongside them: `qa-report.json`, `auth-report.json`,
`interact-report.json`, `final-report.json`, `postdeploy.json`. The folder holds 49 full-page and
interaction captures plus 27 section captures (28 MB) and is not committed.

### 22.7 Defects found

**None that warranted a code change.** Two things looked like defects during the sweep and were
disproved; both are recorded so the next inspection does not repeat the cost.

1. **Empty conveyor plates.** Per-section element screenshots showed 13 blank dark circles, which
   reads as "dish photography missing". A viewport capture with the animations running showed the
   plates fully populated, and the DOM agreed: images `complete`, `naturalWidth` 700–1024,
   `checkVisibility()` true, `object-cover`, no filter or mask. The blank plates were an artefact of
   element screenshots of a tall, animated section, not a rendering bug.
2. **"Registration sends no request."** The first attempt clicked the *Create account* mode tab rather
   than the submit button, because both carry the accessible name "Create account". Targeting
   `button[type="submit"]` produced `201 /api/auth/register`. The site was correct; the test selector
   was not.

A text-overflow detector flagged the belt plate buttons (`scrollWidth` 103–206 vs `clientWidth` 103).
Those are absolutely positioned hover labels inside an `overflow: visible` circular button that only
appear on hover, so the flag is a false positive of the heuristic, not visible clipping.

No layout, spacing, typography, colour, image or animation defect was observed at any of the five
widths, and the black-and-gold identity is intact throughout.

### 22.8 What was deliberately not done

- **Authenticated admin pages.** No administrator credentials exist for this release engineer and none
  were created or guessed. The gate, the 401 on admin APIs and the chunk isolation are verified; the
  dashboard behind the gate is **not tested**. Owner action: sign in at `/admin` and exercise menu,
  orders, reservations and customers.
- **Real reservation and contact writes.** Both flows were driven to a complete payload with the POST
  intercepted and answered locally, so the client path (validation, payload shape, success state) is
  verified without writing production rows. The server-side create path is exercised only by the
  backend's own 56-test suite.
- **Payments.** No charge was attempted; Stripe keys are still unset, so the payment endpoints are
  expected to answer 503 (§18).
- **One throwaway account.** Verifying registration end to end created a real customer record,
  `qa.release.1795776101030@savora.test` (display name "QA Release Check"), with one Dry-Aged Ribeye
  line in its cart. It must be deleted from the production database; no other production data was
  written.
- **`/assets/` cache lifetime.** See §22.3 — an optimisation, not a release blocker, left unchanged.

### 22.9 Remaining blockers and owner-only configuration

Unchanged from §18, plus the deferred item from §21:

- Rotate the production administrator password and remove `SEED_ADMIN_PASSWORD` from the environment.
- Set `IP_HASH_SALT`; configure the SMTP provider; add Stripe keys and the webhook endpoint.
- Move Atlas to a least-privilege user and enable backups.
- Delete the QA account named in §22.8.
- `zod` high advisory: requires a semver-major upgrade to `zod@4.6.7` and a full retest of the
  validation layer.
- `LazyMotion` / `m` refactor across roughly fifteen components (estimated 25–35 kB gzip).

### 22.10 Classification

- **Released and verified:** GitHub `main` at `cf2f443`; Vercel production `READY` on that build's
  exact assets; storefront, all five widths, navigation, conveyor, menu filters, dish dialog, gallery
  lightbox, cart, registration, sign-in, sign-out, reservation validation and confirmation, contact
  validation and payload, admin gate, footer and internal anchors.
- **Released, not verified:** authenticated admin screens (no credentials); server-side reservation
  and contact writes (deliberately not exercised).
- **Not released:** nothing — the deployed assets are exactly the `cf2f443` build.
## 23. Deployment optimization and hardening — 27 November 2026

Scope: the Vercel delivery configuration only. No application source, design, database or customer
data was touched in this section; every change below lives in `vercel.json` except where stated.

### 23.1 Deployment-ID pinning audit

What was inspected, and what it actually controls:

| Surface | Content | Pins a deployment? |
| --- | --- | --- |
| `vercel.json` | headers, rewrites, `ignoreCommand` | No deployment, commit or alias reference |
| `.vercel/project.json` | `projectId`, `orgId`, `projectName` | No — project linkage used by the CLI; without it `vercel` cannot target the project |
| Git integration | repo `singhtolwinder-maker/SIVORA`, production branch `main` | No — it maps a branch to an environment |
| Aliases (`vercel alias ls`) | `savora-restaurant-five`, `-singhtolwinder-maker`, `-git-main-…` all point at the newest production deployment | No — Vercel reassigns them on each production build, verified across four promotions today |
| Domains (`vercel domains ls`) | 0 custom domains | n/a |
| Application code | `grep -rn "dpl_"` over `src/`, `backend/src/`, configs | No matches |
| Report | two deployment IDs in §22.1 | Historical evidence only; markdown cannot influence routing |

**Conclusion: no functional deployment-ID pinning exists, so nothing needed removing.** The two IDs in
§22.1 are release history (they document which builds served production at what time); deleting them
would remove traceability and change nothing operationally. They were deliberately kept, and an
earlier revision that named a *currently live* deployment ID was already replaced with a
content-based description, because that ID moves on every push.

Rollback capability is intact: the deployment history is preserved (the project lists every
production build of the last weeks) and any of them can be promoted back. Rollback itself was **not
exercised**, because doing so would change what production serves.

Production still serves the intended release: the served HTML references `index-BYgQuto2.js`, the
asset name emitted by the `cf2f443` build; every commit since is configuration or documentation.

### 23.2 Caching, and the defect the change exposed

Intended policy, now in `vercel.json`:

| Path | Header | Why |
| --- | --- | --- |
| `/(.*)` | security headers (unchanged) | Applies to every response, including assets |
| `/assets/(.*)` | `public, max-age=31536000, immutable` | Vite emits content-hashed filenames |
| `/images/(.*)` | `public, max-age=86400, stale-while-revalidate=604800` | Filenames are **not** hashed, so immutable would be wrong |
| `/favicon.svg`, `/icons.svg` | `public, max-age=86400, stale-while-revalidate=604800` | Same reasoning |
| `/api/(.*)` | `private, no-store` | Defence in depth for cart, orders, sessions, admin |
| HTML entry | `public, max-age=0, must-revalidate` (Vercel default) | Revalidates so new asset hashes are picked up |

Verified against production with `curl -I` after the deployment:

```
/                         200  text/html                       Cache-Control: public, max-age=0, must-revalidate
/assets/index-BYgQuto2.js 200  application/javascript          Cache-Control: public, max-age=31536000, immutable
                                                                + CSP, X-Frame-Options: DENY preserved
/images/interior-night.jpg 200 image/jpeg                      Cache-Control: public, max-age=86400, stale-while-revalidate=604800
/favicon.svg              200  image/svg+xml                   Cache-Control: public, max-age=86400, stale-while-revalidate=604800
/api/health               200                                  Cache-Control: private, no-store
/api/menu                 200                                  Cache-Control: private, no-store
/api/auth/session         200                                  Cache-Control: private, no-store
```

**Defect found while testing the change.** With the SPA catch-all rewrite in place, a request for a
missing `/assets/*.js` was answered with `index.html` and — once the immutable rule existed — that
HTML was served with `Cache-Control: public, max-age=31536000, immutable`. A stale tab holding an old
`index.html` would fetch an old hashed script, receive HTML, cache it for a year under a script URL,
and fail with a MIME error.

Two fixes were attempted; the first did **not** work and is recorded so it is not retried:

1. Rewrite `/assets/(.*)` to a deliberately missing path (`/__missing_static_asset__`). Vercel
   re-evaluates the rewritten internal path against the remaining rewrites, so it landed on `/index.html`
   again — the response was still `200 text/html`. Rejected.
2. Exclude file-extension paths from the SPA fallback, so missing static files reach Vercel's own 404:
   `"source": "/((?!.*\\.(?:js|mjs|css|map|png|jpg|jpeg|gif|svg|webp|avif|ico|woff|woff2|ttf|otf|json|txt|xml)$).*)"`.
   This is the shipped fix.

Verified after the final deployment:

| Request | Before | After |
| --- | --- | --- |
| `/` | 200 HTML | 200 HTML, revalidate |
| `/menu`, `/admin` (deep links) | 200 HTML | 200 HTML — SPA fallback still works |
| `/assets/index-BYgQuto2.js` | 200 JS | 200 JS, immutable + CSP |
| `/assets/index-AAAAAAAA.js` (nonexistent) | **200 text/html** | **404 text/plain** |
| `/images/nope.jpg` | 200 text/html | 404 text/plain |
| `/api/health`, `/api/menu`, `/api/auth/session` | 200 | 200, `private, no-store` |

Residual, accepted: the 404 for a missing asset inherits the `/assets` immutable header, so a client
caches that 404 for a year. Because asset names are content hashes, the only way a cached 404 could
matter is a future deployment reintroducing byte-identical content under the same name — acceptable
against the alternative of shipping HTML at script URLs. Page rendering after the change was
confirmed in the browser: 0 console errors, all requests 200, hero and 26 dish nodes rendered, 0
broken images.

### 23.3 Skipping documentation-only builds

`vercel.json` now carries:

```
"ignoreCommand": "if git diff --quiet HEAD^ HEAD -- . ':(exclude)*.md' ':(exclude)*.mdx' ':(exclude)docs/**' 2>/dev/null; then exit 0; else exit 1; fi"
```

Vercel's contract for `ignoreCommand`: exit `0` skips the build, non-zero builds. The command diffs
the pushed commit against its parent over every path except Markdown and `docs/**`; if nothing outside
documentation changed, it exits 0 and the build is skipped. If the diff itself fails (no parent
commit, shallow clone), the command exits non-zero and the build runs — failures fall open, never
silently closing the pipeline.

Exit codes measured locally against real commits:

| Commit content | Exit | Meaning |
| --- | --- | --- |
| `SAVORA_FINAL_ENGINEERING_REPORT.md` only | 0 | skip |
| `src/App.jsx` comment | 1 | build |
| `backend/package.json` comment | 1 | build (backend changes are never ignored) |
| `vercel.json` change | 1 | build |

Deliberately **not** excluded: `backend/**`, `package.json`, `package-lock.json`, `.env*`,
`vercel.json`, `index.html`, `src/**`, `public/**`. Only Markdown and `docs/**` are treated as
documentation, so configuration, dependency, environment and build changes always build.

Production test: the commit that added this section changed only
`SAVORA_FINAL_ENGINEERING_REPORT.md`. Vercel created a deployment record for it and cancelled it two
seconds later (status `Canceled`), which is how a skipped build appears in `vercel list`; the
production alias stayed on the preceding `vercel.json` build, which had built normally. The
mechanism therefore works end to end, and normal production deployments are untouched for any
non-documentation change.

### 23.4 Further improvements, ranked

Ordered by impact against risk and effort. None of these were implemented in this release; they are
recommendations for the owner to schedule.

| # | Improvement | Area | Impact | Risk | Effort |
| --- | --- | --- | --- | --- | --- |
| 1 | Serve the 17 JPEGs as responsive WebP/AVIF with `srcset` and width/height; add `fetchpriority="high"` to the hero image | Performance | High — most of the page weight on mobile | Low | Medium |
| 2 | Add `public/robots.txt` and `public/sitemap.xml`; add `Restaurant` JSON-LD and a canonical URL to `index.html` | SEO | High for a restaurant site (rich results, indexing) | Low | Low |
| 3 | Error and uptime monitoring (React error boundary reporting + a 1-minute external check on `/api/health`) | Reliability | High — currently failures are invisible until a customer reports them | Low | Low |
| 4 | Replace `motion` with `LazyMotion` + `m` across ~15 components (≈25–35 kB gzip of the 55 kB motion chunk) | Performance | Medium-high | Medium — animation regressions need re-inspection | High |
| 5 | Self-host and subset Playfair Display + Inter instead of two Google origins | Performance / privacy | Medium — removes 2 DNS+TLS handshakes | Low | Medium |
| 6 | Upgrade `zod` 3 → 4.6.7 for the open high advisory | Security | Medium | High — validation layer needs a full retest | Medium |
| 7 | Run an automated axe-core pass at 390 and 1440, add a skip-to-content link, and confirm focus-visible styles | Accessibility | Medium | Low | Low |
| 8 | Add `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin` alongside the existing CSP | Security | Low-medium | Low | Low |
| 9 | Post-deploy smoke check in CI (health + expected asset hashes + 404 for a bogus asset) | Deployment automation | Medium — catches exactly the class of bug found in §23.2 | Low | Medium |
| 10 | Redis/edge cache or CDN `s-maxage` for the public menu endpoint, with tag-based purge on admin edits | Performance | Low-medium (currently revalidated every load) | Medium — stale menu risk | Medium |
| 11 | Admin dashboard review: pagination/search for orders and reservations, audit log of admin actions | Admin experience | Medium | Medium | Unknown until the dashboard is inspected — it has never been seen by QA (§22.8) |
| 12 | Cached 404s for asset paths: serve a dedicated 404 with `Cache-Control: no-store` if Vercel later exposes per-status headers | Deployment | Low | Low | Low |

The first three are the ones worth doing next: they are cheap, reversible and each addresses a
concrete gap visible in the current release.

### 23.5 Classification

- **Changed and verified in production:** `/assets` immutable caching, `/images` and icon caching,
  `private, no-store` on `/api/*`, 404 instead of the SPA shell for missing static files, SPA deep
  links preserved, documentation-only builds skipped.
- **Investigated, no change required:** deployment-ID pinning (none exists), rollback history
  (intact), production release identity (matches `cf2f443` assets).
- **Not verified:** rollback promotion (would change production), cache behaviour in a real returning
  browser across two deployments (verified by headers and by 404 semantics instead), the ranked
  recommendations (not implemented).
### 23.6 Final state of this configuration release

| Item | Value |
| --- | --- |
| `main` | `304d802` (config change was `e79b87b`; the commits after it are documentation only) |
| Live production deployment | `savora-restaurant-a4f4igjce` (built from `e79b87b`), alias `savora-restaurant-five.vercel.app` |
| Skipped builds observed | Every documentation-only commit pushed during this work — `bpxjblttq`, `crzzc1s4q`, `7mu6sff0m` and the commit after this one — each `Canceled` after 2 s |
| Frontend build | 2032 modules, exit 0, `dist/assets/index-BYgQuto2.js` unchanged |
| Lint | exit 0 |
| Live render check | `h1` "A Taste Worth Remembering", 26 `article` nodes, 0 broken images, no horizontal overflow, 0 console errors, `index-BYgQuto2.js` |
| Live HTTP | `/` 200 · `/menu` 200 · `/admin` 200 · `/assets/index-BYgQuto2.js` 200 · `/assets/<missing>.js` 404 · `/api/health` 200 |

No application source changed in §23, so the deployed bundle is byte-identical to the `cf2f443`
build that passed the §22 QA sweep. Backend and database untouched.

---

## 24. Image delivery, search metadata, keyboard navigation and monitoring

This section closes the four gaps §23.4 ranked first: image weight, SEO files, a skip link and
monitoring. It also records a defect that only appeared once the work was measured on the live site.

### 24.1 What the audit found

| # | Gap | Evidence | Severity |
| --- | --- | --- | --- |
| 1 | Every photograph was served as the original JPEG at its full size, in every slot | `interior-night.jpg` 97 kB for the hero, `dish-ribeye.jpg` 71 kB in a 380 px card; no `srcset` anywhere | High |
| 2 | The conveyor belt requested each plate photo a second time as a CSS mask | 13 originals (1 268 kB) downloaded *in addition to* the AVIFs on the live site, §24.3 | High |
| 3 | No canonical URL, no Open Graph image, no structured data | `index.html` had only `title`/`description`; a shared link rendered as bare text | Medium |
| 4 | No `robots.txt`, no `sitemap.xml` | `/robots.txt` and `/sitemap.xml` returned the SPA shell | Medium |
| 5 | Keyboard users tabbed through the whole navigation on every visit | `<main>` existed but there was no skip target or skip link | Medium |
| 6 | A render error left a blank page and reported nothing | No error boundary in `main.jsx`; nothing reached the API or the logs | High |
| 7 | No uptime check | Outages were discovered by customers | Medium |

### 24.2 Responsive images, generated once and committed

`scripts/optimize-images.mjs` reads the current `public/images/*.jpg`, renders WebP (quality 78,
effort 5) and AVIF (quality 55, effort 4) at 480 px, 768 px and the source width (or just 480/700 for
the two narrow sources), and writes `src/lib/imageManifest.json`. The script is deterministic: a
re-run reproduced the committed manifest byte for byte.

| Measure | Value |
| --- | --- |
| Sources | 17 JPEGs |
| Derivatives committed | 98 files — 49 AVIF + 49 WebP |
| Originals kept | 17 JPEGs, used only as the last `<source>` |
| All originals | 1 768 kB |
| All AVIF variants | 1 540 kB |
| All WebP variants | 2 070 kB |
| All 480 px AVIFs (17 sources) | 262 kB |
| Hero 1392 px | 97 kB JPEG → 51 kB AVIF (−47 %) |
| Dish at 480 px | 71 kB JPEG → 11 kB AVIF (−85 %) |
| Dish at 768 px | 71 kB → 22 kB AVIF (−69 %) |

`src/components/ui/ResponsiveImage.jsx` renders `<picture>` with AVIF, WebP and JPEG sources, a
width `srcset` and a per-slot `sizes`, then the `<img>` carries the layout classes exactly as before,
so no existing style changed. The `<picture>` itself is `display: contents`, which keeps the old
`<img>` sizing rules working. A source missing from the manifest — an absolute URL typed into the
admin editor, for example — falls through to a plain `<img>`, so admin-entered images keep working.
Because the derivatives are committed, neither Vercel nor Render needs `sharp` at build time; the
generator runs from a throwaway `npm i --no-save sharp` and leaves `package.json` and
`package-lock.json` untouched (`npm run optimize:images`).

Migrated call sites: `Hero`, `ChefSpecial`, `Features` (the zoom animation moved to a `motion.div`
wrapper so the scale still applies), `Footer`, `Gallery` (tile and lightbox), `Menu` (card, featured
panel, dialog — now also using the API's `imageAlt` as alt text), `shop/CartDrawer`,
`admin/AdminApp` and the conveyor belt plate plus its dialog.

### 24.3 The duplicate download that only production showed

The first verification pass measured 2 175 kB of image traffic on a cold production load — the AVIFs
(907 kB) plus 1 268 kB of original JPEGs. The JPEG requests had `initiatorType: css` and started
before the first AVIF, which ruled out the `<img>` fallback.

The cause was in `src/components/ui/sushi-conveyor-menu.tsx`: the shade that dims a plate on the back
lane was masked with the plate photo itself —

```js
const mask = `url("${item.image}") 0 0 / 100% 100% no-repeat`;
<span style={{ opacity: 0, WebkitMask: mask, mask }} />
```

A CSS image URL is a download of its own, so the belt fetched every original JPEG again. The shade is
now a circular black overlay (`rounded-[50%]`) on the plate, which dims the same area at the same
depth-based opacity (measured 0 → 0.15 across the lane) with no request.

The `<img>` fallback also changed: it points at an inline transparent SVG and JPEG became a third
`<source>`, so the element's required `src` can never cost a full-size download. Verified on a cold
production load after the fix: 33 image requests, **907 kB total, 0 bytes of JPEG**, 183 kB of JS,
1 107 kB for the whole page.

### 24.4 Search metadata

`index.html` gained an absolute canonical (`https://savora-restaurant-five.vercel.app/`), `og:url`,
`og:site_name`, `og:type` `restaurant.restaurant`, an absolute `og:image` with type/dimensions/alt, a
Twitter summary card and a `Restaurant` JSON-LD block: address (1428 Hudson Street, New York, NY
10013), telephone, geo coordinates, four `openingHoursSpecification` periods, `hasMenu` and
`acceptsReservations`. The block was parsed back out of the live HTML — `Restaurant SAVORA
+1-212-555-0184 4 blocks` — and the live console shows no CSP violation for it.

`public/robots.txt` allows the storefront, disallows `/admin` and `/api/`, and points at the sitemap;
`public/sitemap.xml` lists the single public URL with a `lastmod`. Both are served from the site root
with `text/plain` and `application/xml` respectively.

### 24.5 Keyboard navigation

`<a href="#main" class="skip-link">` is the first focusable element in the storefront; `<main
id="main" tabIndex={-1}>` makes the target focusable and suppresses the page-wide focus ring that
would otherwise appear around the viewport. The link is fixed above the viewport and slides in on
`:focus-visible`. In the preview panel the 180 ms transition does not run because the panel pauses
animations when `document.hidden` is true (the same artefact recorded in §20); with the transition
disabled for measurement the link sat at `top: 12px`, fully visible, while `:focus-visible` matched.

### 24.6 Error reporting and uptime monitoring

- **`src/components/ui/ErrorBoundary.jsx`** wraps the app in `main.jsx`. It shows a branded recovery
  screen ("This page did not finish loading", Reload, Back to the restaurant) instead of a blank page,
  and posts one compact report per failure (message, top of stack, component stack, route) to
  `POST /api/client-errors`. A `reported` flag prevents duplicates from StrictMode's double invoke.
- **`POST /api/client-errors`** (`backend/src/routes/telemetry.routes.js`, controller, zod validator)
  is behind the public-form rate limiter, validates the payload and writes one structured
  `[client-error]` line to the API log next to the request id. Nothing is stored in the database: no
  new collection, no new write path, no data-retention question.
- **`.github/workflows/uptime.yml`** runs every 15 minutes (and on demand): the storefront must serve
  the app shell, `/api/health` through the Vercel rewrite and directly on Render must report a
  connected database, and a missing `/assets/*.js` must return 404 rather than the HTML shell. A
  failure turns the run red, which is the notification — there is no third-party monitor.

The boundary was exercised for real: a temporary harness page rendered a component that throws,
showing the recovery screen and issuing exactly one `POST /api/client-errors` (the request 502'd only
because no local API was running). Both harness files were deleted before committing.

### 24.7 Verification

| Check | Result |
| --- | --- |
| `npm run lint` | PASS — exit 0 |
| `npm run build` | PASS — 2035 modules, `dist/assets/index-CCXmv-si.js` |
| `dist` contents | PASS — `robots.txt`, `sitemap.xml`, 115 image files |
| Backend `npm test` | PASS — 59 tests (56 before, +2 for the endpoint, +1 for the build name), 0 failures |
| Manifest reproducibility | PASS — re-run produced an identical `imageManifest.json` |
| Health build name | PASS locally (asserted in the suite) · NOT LIVE — the field is in `main`, the API still runs the older build |
| Live `/` | PASS — 200 HTML, canonical, OG and JSON-LD present |
| Live `/robots.txt`, `/sitemap.xml` | PASS — 200, correct content types |
| Live image headers | PASS — `image/avif`, `max-age=86400, stale-while-revalidate=604800` |
| Live missing asset | PASS — 404, not the SPA shell |
| Live `/admin`, `/menu`, `/does-not-exist` | PASS — 200 HTML |
| Cold production load | PASS — 52 images all AVIF, 0 broken, 907 kB images, 0 kB JPEG, no overflow, 0 console messages |
| Live menu data | PASS — 26 cards from `/api/menu`, 13 belt plates |
| Skip link | PASS (CSS verified with the transition disabled; the panel cannot animate while hidden) |

### 24.8 Deployment

| Item | Value |
| --- | --- |
| Commits | `6e4cb63` images · `40d2a17` SEO and skip link · `612f898` monitoring · `57c3960` belt fix · `50c13a5`/`ca7514e` report · `c83f2b0` health build name |
| Vercel | `savora-restaurant-medfkmaex` Ready (production), alias `savora-restaurant-five.vercel.app` |
| Render | **Not deployed.** Four pushes reached `main` (`6e4cb63`, `612f898`, `ca7514e`, `c83f2b0`) without a restart: `uptimeSeconds` ran 2 569 → 4 744 continuously and `/api/health` never gained the `commit` field. Auto-deploy was then enabled by the owner, two further pushes followed, and the service still did not rebuild |

### 24.9 Remaining limitations

- **BLOCKED — backend deploy.** `POST /api/client-errors` and the new `commit` field exist in `main`
  but not in production. The Render service never rebuilt for any of the six pushes, and it still did
  not after auto-deploy was switched on, so either the setting did not save or the service tracks a
  different branch. This needs the Render dashboard (`savora-backend-4haz` → Settings → Build &
  Deploy → branch and Auto-Deploy, or Manual Deploy → Deploy latest commit), which is outside my
  access. Until it deploys, the error boundary still catches crashes but its report goes nowhere (the
  failed request is swallowed by design), and the health payload cannot name its build.
- **NOT TESTED — uptime workflow runs.** A scheduled workflow cannot be triggered without a token, so
  its first real run is the next 15-minute tick; it can also be started by hand from the Actions tab.
- **NOT TESTED — admin dashboard.** Still no admin credentials (§22.8). The admin image change was
  compiled and rendered through the storefront only.
- **Deferred** — the `zod` 3 → 4 upgrade (§23.4 item 6), the `LazyMotion` migration (item 4) and
  self-hosted fonts (item 5) remain open.

---

## 25. "Origin is not allowed." — root cause and repair

The error the owner has been chasing for days is not produced by the ordering screen. It is
`403 ORIGIN_NOT_ALLOWED`, raised by the API before any handler runs, whenever the browser's
`Origin` is not the single hostname in `CLIENT_ORIGINS`.

### 25.1 The failing request, traced

| Step | Evidence |
| --- | --- |
| The screen | The cart drawer's "Sign in to start an order" panel — `Sign in / Create account`, full name, email, password, phone (optional) |
| The request | `POST /api/auth/register` (or `/login`) sent by `src/lib/api.js` to same-origin `/api` |
| The rejection point | `backend/src/app.js` `cors()` origin callback, and independently `backend/src/middleware/requestContext.js` `originGuard`, both comparing `Origin` against `config.CLIENT_ORIGINS` by exact string equality |
| The allowlist | One entry, the production alias: `https://savora-restaurant-five.vercel.app` |
| Why the page still looked alive | `GET` requests are exempt, so the menu, session probe and cart calls all worked; only writes failed |

Probes against the live API, `POST /api/auth/register` with a deliberately invalid body so that
validation (422) is distinguishable from rejection (403):

| `Origin` sent | Status | Meaning |
| --- | --- | --- |
| `https://savora-restaurant-five.vercel.app` | 422 | accepted, reached validation |
| `https://savora-restaurant-medfkmaex-singhtolwinder-maker.vercel.app` | **403 ORIGIN_NOT_ALLOWED** | a real Vercel deployment URL |
| `https://savora-restaurant-five-git-main-singhtolwinder-maker.vercel.app` | **403 ORIGIN_NOT_ALLOWED** | the branch alias |
| `http://localhost:5173` | 403 | local development against production |
| `https://evil.example` | 403 | correct, this one should fail |
| none | 422 | curl and server-to-server still pass |

A real browser registration was then run against the production alias with a controlled account
(`qa.origincheck.1130@example.com`): `POST /api/auth/register → 201`, followed by
`GET /api/cart → 200`. **The production alias has been working the whole time.** Every other
hostname that serves the same build answers the same screen with "Origin is not allowed."

### 25.2 Why previous attempts did not resolve it

Two reasons, both visible in the earlier reports.

1. **Each attempt was verified on the alias.** §4.1 of the previous report concludes "not
   reproducible in production: a POST from the Vercel origin reached validation (422) and the
   preflight returned 204". That is true — for the alias. The browser that kept failing was on a
   different host, and every fix was signed off against the one host that already worked.
2. **The allowlist is a list of hostnames, and hostnames multiply.** Vercel creates a new deployment
   URL per deploy (`…-<hash>-singhtolwinder-maker.vercel.app`) plus a branch alias, so any manual
   addition to `CLIENT_ORIGINS` is stale on the next deploy. A configuration entry cannot fix a
   value that changes every release, which is why the symptom returned after each repair.

There are also two independent guards, so a change to either one alone leaves the other rejecting.

### 25.3 The repair

One decision, `isTrustedOrigin(req)` in `backend/src/middleware/requestContext.js`, used by both
guards:

1. `Origin` is in `CLIENT_ORIGINS` → allowed, exactly as before.
2. `Origin`'s host equals `x-forwarded-host` **and** that host is a `*.vercel.app` deployment of
   this project → allowed. Vercel's external rewrite sets `x-forwarded-host` to "the host the
   visitor requested" (its rewrite documentation lists `x-real-ip`, `x-forwarded-for`,
   `x-forwarded-host`, `x-forwarded-proto`). When the browser's origin names that same host, the
   request is same-origin traffic through this deployment's own proxy — no third party is
   involved — so preview URLs and branch aliases work without being enumerated.
3. Anything else → `403 ORIGIN_NOT_ALLOWED`, as before.

`app.js` now passes the same decision to `cors` through its delegate form, so CORS and the CSRF
guard can no longer disagree, and `origin: false` is never reached for an accepted origin. The
rejection response gained the received `origin` in `error.details`, and the server prints its
allowlist at boot, so a rejection can be diagnosed from the response and the deploy log instead of
by guessing. No environment variable was added, removed or changed.

**Security is unchanged in kind:** the allowlist stays exact, no wildcard is involved, cookies stay
`HttpOnly` + `Secure` + `SameSite=Lax` on their existing paths, JWTs, refresh rotation and the rate
limiters are untouched, and a request that merely *claims* someone else's forwarded host is still
refused.

**The platform restriction was added after production testing, not before it.** Both headers travel
with the request, so the first deployed version of the rule accepted a hostile origin that supplied
its own matching `x-forwarded-host` (`403` was expected, `422` came back) — reachable because the
API also answers directly on its Render hostname. The rule now additionally requires the forwarded
host to sit under `.vercel.app`, the domain this deployment is served from, which is where the
host genuinely is this project's own deployment. A custom domain the owner adds belongs in
`CLIENT_ORIGINS` as before.

### 25.4 Tests

`cd backend && npm test` — **63/63 pass** (59 before, +4 for this defect):

| Test | Result |
| --- | --- |
| `accepts a deployment URL proxied by that same deployment` | PASS — no longer 403 |
| `rejects an origin that only claims someone else's forwarded host` | PASS — 403, `ORIGIN_NOT_ALLOWED` |
| `rejects a foreign origin that matches its own forwarded host` | PASS — 403; added after production exposed the gap |
| `answers preflight for a deployment URL with that origin` | PASS — 204, `Access-Control-Allow-Origin` echoes it, credentials allowed |
| `rejects cross-origin state changes` (existing) | PASS — still 403 |
| Cookie scope and `SameSite` (existing) | PASS |
| Mongo operator injection, prototype pollution (existing) | PASS |

### 25.5 Deployment status

| Item | Value |
| --- | --- |
| Vercel | nothing to deploy — the fix is server-side; the production alias still serves the unchanged frontend |
| Render | **deployed and live**, `RENDER_GIT_COMMIT` = `d631cf9` (health reported `uptimeSeconds: 12` immediately after the restart) |

The earlier "not deployed" conclusion had a second cause worth recording. Render builds
`singhtolwinder-maker/SAVORA-BACKEND` — a separate copy of this backend — not
`SIVORA/my-site/backend`, which is where the repair was first committed. Its `RENDER_GIT_COMMIT`
(`6f34236`, "fourth comit", 27 Nov) is therefore a real commit, just not one in this repository,
so the "commit that does not exist" reading was a symptom of looking in the wrong repository.
The two trees were compared: they differ in exactly the five files this defect touches and nowhere
else, so the same change was committed to that repository as `7cc9b11` and the follow-up hardening
as `d631cf9`, and Render rebuilt on each push.

### 25.6 Production verification (measured, not inferred)

All timestamps UTC, against the live services on 30 Nov 2026.

| # | Probe | Expected | Measured |
| --- | --- | --- | --- |
| 1 | `POST /api/auth/register`, `Origin` + `X-Forwarded-Host` = deployment URL | not 403 | **422** (validation) |
| 2 | same, branch alias host | not 403 | **422** |
| 3 | same, allowlisted alias origin | not 403 | **422** |
| 4 | foreign `Origin` with its own matching forwarded host | 403 | **403** `ORIGIN_NOT_ALLOWED` |
| 5 | `Origin: https://evil.example` with our forwarded host | 403 | **403** |
| 6 | trusted origin with a forged forwarded host | not 403 | **422** (allowlist match; forwarded host not consulted) |
| 7 | no `Origin` header | not 403 | **422** |
| 8 | `OPTIONS` preflight, deployment origin | 204 + `Access-Control-Allow-Origin` | **204**, ACAO echoes the origin, `Access-Control-Allow-Credentials: true` |
| 9 | `OPTIONS` preflight, `https://evil.example` | 403, no ACAO | **403**, no ACAO |

Account flow through `https://savora-restaurant-five.vercel.app` (the visitor path, i.e. through the
Vercel rewrite), with a fresh controlled account `qa.prodfix.1130@example.com`:

| Step | Result |
| --- | --- |
| Register | **201**, `savora_at` + `savora_rt` cookies set (`HttpOnly`) |
| `GET /api/auth/session`, `GET /api/auth/me` | **200** each |
| `GET /api/cart` | **200**, empty cart |
| `POST /api/cart/items` (cheesecake) | **200**, line added |
| `PATCH /api/cart/items/:id` → qty 3 | **200**, `lineTotalCents: 3600` |
| `DELETE /api/cart/items/:id` | **200**, cart empty again |
| Logout | **200**, both cookies cleared |
| `GET /api/cart` after logout | **401** `AUTH_REQUIRED` |
| Login with the same credentials | **200**, cookies re-issued |
| Login with a wrong password | **401** `INVALID_CREDENTIALS` |
| `POST /api/cart/items` with `Origin: https://evil.example` and a valid session cookie | **403** `ORIGIN_NOT_ALLOWED` |

Browser pass on the production alias (packaged Chromium): the page rendered, the account was created
from the drawer form, the header changed from "Sign in" to the account button, an item was added from
the menu card, `SIGN OUT` returned the header to "Sign in", signing in again restored the cart
(1 dish, $12.00 + $1.07 tax = $13.07). Network log for the whole session: `POST /api/auth/register`
**201**, `GET /api/cart` **200**, `GET /api/auth/session` **200**, `POST /api/cart/items` **200**,
`POST /api/auth/logout` **200**, `POST /api/auth/login` **200**, `GET /api/cart` **200** — no failed
requests, and the console produced **no messages at all**, so no CSP, CORS or hydration errors.

**Not verified, and why:**

- The Render log stream itself needs dashboard credentials this session does not have. The
equivalent evidence is the server-issued `requestId` on every response above and the status codes;
no 5xx was observed from any probe.
- The admin dashboard still has no test credentials, so admin screens remain untested.
- The `*.vercel.app` restriction assumes the deployment stays on the platform domain. If the site
  moves to a custom domain, that domain must be added to `CLIENT_ORIGINS`.

