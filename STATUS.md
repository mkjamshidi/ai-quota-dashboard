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

## v1.2.0 Full Coverage Table (2026-12-27)
APK: `quota-offline-v1.2.0.apk` (`versionCode 3`, `97,028` bytes, same cert `11db119af6af5af970927d9ea6aa063c1240992eb4e99c02f84b236bc1dd65ed`).
Tests: `buckets.test.js` 11/11 passed; `coverage.test.js` 58/58 (100%).

# جدول کامل پوشش سطل‌ها (Bucket Coverage — v1.2.0)

- منبع API: `checked_at = 2026-12-27T09:31:00-05:00` (14 سرویس / 23 پنجره)
- منبع Google: 5 گروه / 35 مورد
- پوشش کل: **58/58 (۱۰۰٪)**

## جمع‌بندی بر اساس بخش
| بخش | پیاده‌سازی‌شده / کل |
| --- | --- |
| Home (کارت‌های اصلی) | 5/5 |
| Google (جزئیات) | 35/35 |
| Muse | 1/1 |
| Codex | 2/2 |
| Copilot | 2/2 |
| Others (شامل AI Studio) | 14/14 |
| **کل پنجره‌ها + موارد Google** | **58/58** |

## جدول کامل همه ۵۸ مورد
| # | منبع | service | window kind/label | bucket type | next refill known? | expiry known? |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | api/data | Antigravity | weekly / هفتگی Gemini | `nested` | بله | نامشخص |
| 2 | api/data | Antigravity | 5h / پنج‌ساعته | `nested` | بله | نامشخص |
| 3 | api/data | Codex | 5h / پنج‌ساعته | `nested` | بله | نامشخص |
| 4 | api/data | Codex | weekly / هفتگی | `nested` | بله | نامشخص |
| 5 | api/data | Gemini | 5h / پنج‌ساعته | `nested` | بله | نامشخص |
| 6 | api/data | Gemini | weekly / هفتگی | `nested` | بله | نامشخص |
| 7 | api/data | Claude | unknown / سهمیه رایگان | `unknown` | نامشخص | نامشخص |
| 8 | api/data | Muse | weekly / هفتگی | `single` | بله | نامشخص |
| 9 | api/data | Lovable | daily / روزانه | `nested` | بله | نامشخص |
| 10 | api/data | Lovable | monthly / ماهانه | `nested` | نامشخص | نامشخص |
| 11 | api/data | Replit | monthly / اعتبار ماهانه | `nested` | نامشخص | نامشخص |
| 12 | api/data | Replit | daily / Free mode | `nested` | نامشخص | نامشخص |
| 13 | api/data | v0 | one-time / اعتبار یک‌باره | `one-time` | نامشخص | نامشخص |
| 14 | api/data | Figma | daily / AI روزانه | `nested` | نامشخص | نامشخص |
| 15 | api/data | Figma | monthly / AI ماهانه | `nested` | نامشخص | نامشخص |
| 16 | api/data | Canva | monthly / AI ماهانه | `single` | نامشخص | نامشخص |
| 17 | api/data | Google AI Studio | minute / دقیقه‌ای | `nested` | نامشخص | نامشخص |
| 18 | api/data | Google AI Studio | daily / روزانه | `nested` | نامشخص | نامشخص |
| 19 | api/data | OpenRouter | minute / مدل رایگان دقیقه‌ای | `nested` | نامشخص | نامشخص |
| 20 | api/data | OpenRouter | daily / مدل رایگان روزانه | `nested` | بله | نامشخص |
| 21 | api/data | Cloudflare D1 | daily / سهمیه روزانه | `single` | بله | نامشخص |
| 22 | api/data | GitHub Copilot | monthly / پیشنهاد درون‌خطی | `single` | نامشخص | نامشخص |
| 23 | api/data | GitHub Copilot | monthly / اعتبار شامل‌شده | `single` | نامشخص | نامشخص |
| 24 | /google | Google One Storage | one-time / فضا | `one-time` | نامشخص | نامشخص |
| 25 | /google | Gemini | 5h / ۵ ساعته | `single` | نامشخص | نامشخص |
| 26 | /google | Gemini | weekly / هفتگی | `single` | بله | نامشخص |
| 27 | /google | Google Flow | monthly / اعتبار ماهانه | `single` | بله | نامشخص |
| 28 | /google | Family sharing | unknown / اعضا | `unknown` | نامشخص | نامشخص |
| 29 | /google | Gemini context | unknown / زمینه | `unknown` | نامشخص | نامشخص |
| 30 | /google | Flow Music | monthly / ماهانه | `unknown` | نامشخص | نامشخص |
| 31 | /google | Google Cloud credits | monthly / ماهانه | `unknown` | نامشخص | نامشخص |
| 32 | /google | Jules tasks | daily / روزانه | `unknown` | نامشخص | نامشخص |
| 33 | /google | Jules concurrent | unknown / هم‌زمان | `unknown` | نامشخص | نامشخص |
| 34 | /google | NotebookLM · دفترها | unknown / کل | `unknown` | نامشخص | نامشخص |
| 35 | /google | NotebookLM · منابع هر دفتر | unknown / هر دفتر | `unknown` | نامشخص | نامشخص |
| 36 | /google | NotebookLM · گفت‌وگو | daily / روزانه | `unknown` | نامشخص | نامشخص |
| 37 | /google | NotebookLM · Audio Overview | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 38 | /google | NotebookLM · Video Overview | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 39 | /google | NotebookLM · Reports | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 40 | /google | NotebookLM · Flashcards | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 41 | /google | NotebookLM · Quizzes | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 42 | /google | NotebookLM · Infographics | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 43 | /google | NotebookLM · Slide decks | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 44 | /google | NotebookLM · Shared notebooks | unknown / اشتراکی | `unknown` | نامشخص | نامشخص |
| 45 | /google | NotebookLM · Deep Research | monthly / ماهانه | `unknown` | نامشخص | نامشخص |
| 46 | /google | NotebookLM · Styles | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 47 | /google | NotebookLM · Personas | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 48 | /google | NotebookLM · Data tables | unknown / سقف | `unknown` | نامشخص | نامشخص |
| 49 | /google | Antigravity · Gemini models | 5h / ۵ ساعته | `unknown` | نامشخص | نامشخص |
| 50 | /google | Antigravity · Gemini models | weekly / هفتگی | `unknown` | نامشخص | نامشخص |
| 51 | /google | Antigravity · Claude/GPT models | 5h / ۵ ساعته | `unknown` | نامشخص | نامشخص |
| 52 | /google | Antigravity · Claude/GPT models | weekly / هفتگی | `unknown` | نامشخص | نامشخص |
| 53 | /google | Antigravity AI credits | monthly / ماهانه | `unknown` | نامشخص | نامشخص |
| 54 | /google | Deep Research | unknown / دسترسی | `unknown` | نامشخص | نامشخص |
| 55 | /google | Gemini در Gmail / Docs / Vids | unknown / دسترسی | `unknown` | نامشخص | نامشخص |
| 56 | /google | Meet notes | unknown / دسترسی | `unknown` | نامشخص | نامشخص |
| 57 | /google | Google Photos AI | unknown / دسترسی | `unknown` | نامشخص | نامشخص |
| 58 | /google | Flow / Veo / Whisk | unknown / دسترسی | `unknown` | نامشخص | نامشخص |
