# Architecture — AI Quota Dashboard

## Purpose
Independent Persian RTL dashboard of the owner's AI-service quotas, usable on a phone and not dependent on any single AI agent. If one agent's quota ends, another agent takes over from this repo.

## Live surfaces
- Main cards: https://quota.shoottshoot.com/ (Google hero → Muse → Codex → GitHub Copilot → سایر)
- Google quotas (35 items): https://quota.shoottshoot.com/google
- Other services: https://quota.shoottshoot.com/others
- JSON: https://quota.shoottshoot.com/api/data · Health: https://quota.shoottshoot.com/health
- Backup domain: https://ai-quota-dashboard.mk-jamshidi.workers.dev/
- Repo: https://github.com/mkjamshidi/ai-quota-dashboard
- Offline Android APK (Drive): https://drive.google.com/uc?export=download&id=1pANip4jgRtQf2mENnIB0CtIhJEnz_j-U

## Components
- `worker.js` — single Cloudflare Worker. Server-renders `/`, `/google`, `/others` (never blank if JS/API fails), serves `/api/data`, `/health`, `/icons/<id>`, PWA manifest + service worker (offline cache).
- `data.json` (private copy only) — fallback quota data baked in at deploy. `data.sample.json` in this public repo has sample/unknown values only.
- `icons/` — real service icons, embedded base64 into the Worker at deploy (no hotlinks).
- `deploy.mjs` — bundles worker + icons + fallback data, deploys via Cloudflare API, sets KV binding + `UPDATE_TOKEN` secret, custom domain + workers.dev subdomain. It does **not** overwrite live KV data.
- Cloudflare KV namespace `AI_QUOTA`, key `quota-data-v1` — live data, takes precedence over baked fallback.
- Offline APK (`com.shoottshoot.quota`, built by Gemini Agent) — bundles pages/icons/last JSON, computes countdowns on-device, syncs public `/api/data` when online. Source zip in Drive `prj-simorgh/quota-offline-app`.

## Data flow
Agent checks each service's real usage page (authenticated browser) → writes values into JSON (schema `ai-quota-dashboard.v1`) → `PUT /api/data` with `Authorization: Bearer <UPDATE_TOKEN>` → KV → Worker server-renders cards/bars/countdowns → phone PWA/APK reads it. Countdowns are computed client-side from `reset_at`; unknown reset stays honestly "نامشخص".

## Decisions
- No scraping authenticated usage pages from the Worker: no official quota API for most subscriptions, session cookies must never be embedded. Values are agent/manual updates; countdowns and source links are automatic.
- مداد رنگی bar colors; each window (5h/daily/weekly/monthly) is its own bar; renew time at bar end.
- Main page hierarchy: Google (35 quotas) largest, then Muse, Codex, GitHub Copilot, then سایر. Google services are not duplicated in سایر.
- Public repo contains no secrets and no personal quota values; live values live only in KV.

## External services (no secrets here)
Cloudflare Workers + KV (account/zone IDs are in private deploy copy), Google Drive (APK), GitHub repo above. `UPDATE_TOKEN` value lives only as Worker secret + owner's local secret file — never commit it.

## Bucket & Threshold Algorithm (v1.1.0)
- Shared zero-dependency module: `web/buckets.js` (also bundled in APK `assets/www/buckets.js`).
- Inputs: `now`, `windowKind` (`5h` | `daily` | `weekly` | `monthly`), `resetAt`, `validUntil`, `remainingPercent`.
- Outputs: `fullCount` + at most 1 partial bucket (`partialDurationMs`) with exact ISO `[start, end]` timestamps, `refillsBeforeExpiry`, and nested `5h`-in-`weekly` count (`refillsBeforeWeeklyReset`).
- Formulas:
  - `windowMs`: `5h=18,000,000ms`, `daily=86,400,000ms`, `weekly=604,800,000ms`, `monthly=2,592,000,000ms`.
  - Normal case (`now < resetAt <= validUntil`): first bucket = `[now, resetAt]` (partial if `< windowMs`), tail = `validUntil - resetAt` partitioned into `floor(tail / windowMs)` full buckets + optional partial tail `tail % windowMs`.
  - Refills before weekly reset: `1 + floor((resetWeeklyMs - reset5hMs - 1) / 5h)` when `now < reset5h < resetWeekly`, `0` when `reset5h >= resetWeekly`, `null` when either timestamp is unknown.
  - **Math honesty:** `DEFAULT_5H_TO_WEEKLY_RATIO_PCT = null` by default because 5h% and weekly% are percentages of distinct quotas. No fabricated token counts or conversion ratios are emitted unless an evidenced ratio is supplied.
- Unit tests (`node tests/buckets.test.js`): 6/6 passed (4w+2d expiry, nested 5h-in-weekly, partial first bucket, expiry before reset, 0%/100% edges, null reset/expiry).

## Universal Bucket Coverage (v1.2.0)
- Shared engine: `web/buckets.js` (nested/single/one-time/unknown).
- Math honesty: `DEFAULT_5H_TO_WEEKLY_RATIO_PCT = null`.
- Audit: `node tests/coverage.test.js` -> API 23/23 + Google 35/35 = 58/58 (100%).
