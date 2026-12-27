# AI Quota Dashboard

Independent Persian RTL quota dashboard for AI services, deployed on Cloudflare Workers with KV-backed data and an installable PWA.

Live:
- https://quota.shoottshoot.com/
- https://quota.shoottshoot.com/google
- https://quota.shoottshoot.com/others

## Offline goal
Convert this dashboard into an offline-first Android phone app: cache pages, icons and last quota JSON on-device, compute renew countdowns locally, show last verified data without network, and sync fresh `/api/data` when online.

## Data and secrets
`data.sample.json` contains sample values only. Live personal quota data lives in Cloudflare KV. The update endpoint requires a Worker secret named `UPDATE_TOKEN`; never commit its value.

## Deploy
`deploy.mjs` bundles `worker.js`, icons and fallback data, then deploys the Worker. Configure Cloudflare credentials and the update token outside the repository.
