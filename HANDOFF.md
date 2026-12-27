# Handoff — AI Quota Dashboard

Read README.md, ARCHITECTURE.md, STATUS.md first. Goal: phone-visible quota bars that survive any single agent running out of quota.

## Live URLs
- https://quota.shoottshoot.com/ · /google · /others · /api/data · /health
- Backup: https://ai-quota-dashboard.mk-jamshidi.workers.dev/
- Repo: https://github.com/mkjamshidi/ai-quota-dashboard
- APK: https://drive.google.com/uc?export=download&id=1pANip4jgRtQf2mENnIB0CtIhJEnz_j-U

## Next steps (in order)
1. Confirm owner installed APK; fix any on-device layout bug from screenshot.
2. Push current public copy (worker.js, data.sample.json, icons/, ARCHITECTURE/STATUS/HANDOFF) to GitHub repo; verify files visible.
3. Refresh quota values: check each service usage page, update private `data.json`, PUT to `/api/data` with Bearer update token, verify `/` and `/api/data`.
4. Rebuild offline APK including Copilot card; deliver direct-download link only.
5. Before delegating to any agent: check its remaining quota/reset on this dashboard and name a fallback.

## Commands
- Deploy Worker: `node deploy.mjs` (private copy with real `data.json`; needs Cloudflare connector/credentials outside repo). Deploy does not overwrite KV live data.
- Update live data: `PUT https://quota.shoottshoot.com/api/data` with `Authorization: Bearer <UPDATE_TOKEN>` and full schema `ai-quota-dashboard.v1` JSON. PUT without token must return 401.
- Verify: `curl https://quota.shoottshoot.com/health`, `curl https://quota.shoottshoot.com/api/data`, open `/`, `/google`, `/others` on mobile width.

## Rollback
Redeploy previous worker.js from git history; KV data is separate — restore previous JSON via PUT if a bad update lands.

## Test checklist
- [ ] Main page order: Google → Muse → Codex → GitHub Copilot → سایر
- [ ] Copilot bars 98% / 91%, renew unknown, icon renders
- [ ] /others has 8 services, no Google/Muse/Codex/Copilot duplication
- [ ] /google shows 35 items
- [ ] Page content present in initial HTML (no JS dependency)
- [ ] PUT without token = 401

## Quota state + fallback
Check the dashboard itself before starting. At last check: Gemini ready, Claude available (remaining unknown), Antigravity weekly refreshed 2026-12-27 09:28 EST, Codex 5h reset 10:50 EST, Muse weekly low (reset Jan 1). Fallback order: Gemini Agent → Antigravity → Codex → Claude.

## Do NOT touch
- Never commit `UPDATE_TOKEN`, cookies, passwords, or personal quota values to the public repo.
- Never embed authenticated session cookies in the Worker/APK.
- Do not fabricate remaining/reset values; unknown stays unknown.
- Update STATUS.md/HANDOFF.md and commit/push before reporting done.

## Apply v1.1.0 Patch (if pushing from local machine)
```bash
git clone https://github.com/mkjamshidi/ai-quota-dashboard.git
cd ai-quota-dashboard
git checkout ffe989c
git am /path/to/0001-feat-v1.1.0-bucket-algorithm-tests-and-docs.patch
node tests/buckets.test.js
git push origin main
```

## Apply Combined v1.1+v1.2 Patch (base `ffe989c`)
```bash
git checkout ffe989c
git am 0001-feat-v1.2.0-full-bucket-coverage-58-58-tests-and-doc.patch
node tests/buckets.test.js
node tests/coverage.test.js
git push origin main
```
