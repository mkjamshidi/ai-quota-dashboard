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
| 16 | api/data | Canva | monthly / AI ماهانه | `unknown` | نامشخص | نامشخص |
| 17 | api/data | Google AI Studio | minute / دقیقه‌ای | `nested` | نامشخص | نامشخص |
| 18 | api/data | Google AI Studio | daily / روزانه | `nested` | نامشخص | نامشخص |
| 19 | api/data | OpenRouter | minute / مدل رایگان دقیقه‌ای | `nested` | نامشخص | نامشخص |
| 20 | api/data | OpenRouter | daily / مدل رایگان روزانه | `nested` | بله | نامشخص |
| 21 | api/data | Cloudflare D1 | daily / سهمیه روزانه | `single` | بله | نامشخص |
| 22 | api/data | GitHub Copilot | monthly / پیشنهاد درون‌خطی | `unknown` | نامشخص | نامشخص |
| 23 | api/data | GitHub Copilot | monthly / اعتبار شامل‌شده | `unknown` | نامشخص | نامشخص |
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
