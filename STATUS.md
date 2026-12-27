# Status — AI Quota Dashboard

Updated: 2026-12-27 ~09:32 America/New_York (18:02 Asia/Tehran)

## Done (verified live)
- Independent dashboard on Cloudflare: https://quota.shoottshoot.com/ + workers.dev backup; `/health` ok, KV-backed `/api/data`.
- Card main page: Google hero (35 quotas, `/google`), Muse, Codex, GitHub Copilot, سایر (`/others`: Claude, Lovable, Replit, v0, Figma, Canva, OpenRouter, D1).
- Google page: 35 Google AI Pro / Google One items in 5 groups; only 4 have live remaining (storage, Gemini 5h/weekly, Flow credits); rest cap-only or expanded, labeled honestly.
- GitHub Copilot Free added as its own main card after Codex: inline suggestions 98% remaining, included credits 91% remaining, renew unknown (billing period Dec 1–31, 2026 not labeled reset). Source: https://github.com/settings/copilot/features
- Real service icons embedded in Worker; PWA installable; server-rendered (no blank page); service worker offline cache.
- Public repo https://github.com/mkjamshidi/ai-quota-dashboard (sanitized sample data, no secrets).
- Offline Android APK built by Gemini Agent, signed, 87 KB: https://drive.google.com/uc?export=download&id=1pANip4jgRtQf2mENnIB0CtIhJEnz_j-U — first on-device install is the real device test (not yet confirmed by owner).

## In progress
- Owner installs/tests APK on phone.
- Push latest docs + Copilot changes to GitHub repo (icons folder not yet in repo).

## Not yet
- Automatic quota refresh: no official quota API for most services; an agent with quota must re-check usage pages and PUT fresh JSON (hourly ideal).
- Antigravity Claude/GPT group quota not visible on web; Claude remaining/reset not shown by Claude.
- APK rebuild after Copilot card addition (APK snapshot predates it; online sync pulls fresh `/api/data`).

## Blockers / known issues
- Authenticated usage pages cannot be read by the Worker itself (by design; never embed cookies/passwords).
- Values go stale between agent checks; UI shows checked_at and stale state honestly.

## v1.1.0 Update (2026-12-27)
- Rebuilt offline Android APK `quota-offline-v1.1.0.apk` (`com.shoottshoot.quota`, `versionCode 2`, `92,932` bytes, same signing cert SHA-256 `11db119af6af5af970927d9ea6aa063c1240992eb4e99c02f84b236bc1dd65ed` as v1.0.0 for in-place upgrade).
- Bundled fresh live snapshot (`checked_at: 2026-12-27T09:31:00-05:00`, 14 services, 23 windows, 21 icons including `copilot.svg`).
- Added shared pure-JS bucket/threshold module (`web/buckets.js`) + compact RTL Persian nested weekly/5h bucket UI + 6/6 passing unit tests (`tests/buckets.test.js`).
- GitHub push not possible from sandbox (no `gh` CLI / git credentials); ready-to-apply patch uploaded to Drive `prj-simorgh/quota-offline-app`.
