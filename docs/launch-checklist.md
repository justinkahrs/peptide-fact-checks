# Peptide Fact Checks Launch Checklist

## Phase 0 Accounts

- Point `peptidefactchecks.com`, `www`, `admin`, `automation`, and `media` DNS records at the host.
- Create Meta Business portfolio, Facebook app, Facebook Page, and Instagram professional account.
- Create TikTok developer account and app. Use draft/sandbox mode until direct-post review is complete.
- Create Mixpost workspace and connect Instagram/TikTok services.
- Create Privacy Policy, Terms, Methodology, and Affiliate Disclosure pages.
- Configure MinIO behind `media.peptidefactchecks.com` before TikTok domain verification.

## Phase 1 Local Alpha

- Run `npm install`, `npm run build`, `docker compose up -d postgres redis minio web video-worker directus n8n`.
- Run `npm run db:migrate` and `npm run db:seed`.
- Confirm Directus shows app collections and the `review_queue` view.
- Import `automation/n8n/workflows/*.json`.
- Execute `01-manual-source-to-draft.json` with the default dry-run payload.
- Render the sample video via the video worker.
- Confirm an approved claim page includes grade, sources, last-reviewed date, disclosure state, and no dosing instructions.

## Production Gate

- Rotate every secret in `.env`.
- Set all public URLs to HTTPS domains.
- Disable `AI_DRY_RUN` only after source-grounded prompts and review gates have passed tests.
- Keep TikTok as draft upload until direct-post approval is complete.
- Do not activate automatic publishing for high-risk claims.

