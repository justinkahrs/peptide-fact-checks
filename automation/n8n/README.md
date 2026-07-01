# n8n Workflow Exports

Import these JSON files in n8n. They are built around HTTP API integration, scheduled task, database logging, and webhook/error-handler patterns.

Set these n8n environment variables:

- `WORKFLOW_API_BASE_URL=http://web:4321`
- `WORKFLOW_API_KEY=<same as .env WORKFLOW_API_KEY>`
- `PEPTIDEFACTCHECKS_WORKFLOW_API_BASE_URL=http://peptide-fact-checks-web:4321` when running from the shared Senna n8n instance
- `PEPTIDEFACTCHECKS_WORKFLOW_API_KEY=<same as the Peptide Fact Checks VPS WORKFLOW_API_KEY>` when running from the shared Senna n8n instance
- `PEPTIDECHECK_DISCOVERY_LIMIT=5`
- `PEPTIDECHECK_DISCOVER_EMERGING_PEPTIDES=true`
- `PEPTIDECHECK_EMERGING_SOURCE_LIMIT=25`
- `PEPTIDECHECK_AUTOPILOT_CLAIM_LIMIT=25`
- `PEPTIDECHECK_AUTO_PUBLISH_SAFE_CLAIMS=true`
- `VIDEO_WORKER_URL=http://video-worker:4100`
- `MIXPOST_API_URL=http://mixpost:80`
- `MIXPOST_API_TOKEN=<optional>`
- `MIXPOST_API_BASE_URL=https://mixpost.senna-automation.com/mixpost/api`
- `MIXPOST_WORKSPACE_ID=132d4acd-c248-4519-9952-6bfe4395c7ce`
- `MIXPOST_INSTAGRAM_ACCOUNT_ID=9`
- `PEPTIDECHECK_SOCIAL_PLATFORMS=instagram`
- `PEPTIDECHECK_SOCIAL_DRAFT_LIMIT=1`
- `PEPTIDECHECK_SOCIAL_DRY_RUN=false`
- `GITHUB_OWNER=justinkahrs`
- `GITHUB_REPO=peptide-fact-checks`
- `GITHUB_BASE_BRANCH=main`
- `STATIC_CONTENT_BRANCH_PREFIX=peptide-fact-checks/content`

The static publisher uses the same n8n GitHub credential pattern as Senna Automation's blog PR workflow: a predefined `githubApi` credential named `GitHub account`. Do not configure a separate `GITHUB_TOKEN` environment variable for this workflow.

`07-static-content-publisher.json` can run in two modes:

- Scheduled/manual/webhook mode calls `WORKFLOW_API_BASE_URL` to export the latest approved static content bundle, then opens a GitHub PR.
- Tool mode starts from `When Executed by Another Workflow`, accepts either a raw static content bundle or `{ "bundle": ... }`, then opens the GitHub PR without calling the Peptide API. Use this mode on the shared Senna n8n instance if only that instance has the GitHub credential.

`09-static-content-pr-tool.json` is the tool-only version for the shared n8n instance. It has no schedule and does not call `WORKFLOW_API_BASE_URL`; it only accepts the static content bundle from a parent workflow and performs the GitHub branch, commit, and PR steps with the shared `GitHub account` credential.

Start with `01-manual-source-to-draft.json`; it exercises the Phase 1 dry-run path end to end.

Use `02-daily-source-discovery.json` for scheduled PubMed and ClinicalTrials.gov discovery. Use `03-evidence-checker.json` to call the workflow API for live PubMed, ClinicalTrials.gov, and regulatory evidence retrieval; linked evidence is stored as pending review and graded provisionally. Use `08-research-autopilot.json` for the full scheduled loop: known-source discovery, emerging peptide detection, claim extraction, evidence retrieval, content drafts, and conservative review gating. Use `07-static-content-publisher.json` after review approval or safe auto-publication; it exports approved database content to `apps/web/src/content/public-data.json`, creates a GitHub branch, and opens a PR so Vercel can deploy the static site after merge. Use `09-static-content-pr-tool.json` when a separate parent workflow already has the bundle and only needs the shared n8n GitHub PR mechanism.

On the shared Senna Automation VPS, use `10-remote-research-autopilot-and-pr.json` as the active scheduled parent. It calls the Peptide Fact Checks API through `PEPTIDEFACTCHECKS_WORKFLOW_API_BASE_URL`, auto-publishes only safe eligible claims, exports the static content bundle when new safe claims are published, and then calls `09-static-content-pr-tool.json` to open the GitHub PR. Keep `07-static-content-publisher.json` inactive after manual PR runs to avoid duplicate daily PRs while an earlier content PR is still open.

Use `11-social-mixpost-publisher.json` for Instagram/Mixpost draft creation. It calls `/api/workflows/social-publisher`, which selects approved social reel drafts, refreshes the script/caption through `packages/core/src/social-copy.ts`, renders a video if needed, uploads the rendered video to Mixpost media, creates a draft in the Peptide Fact Checks workspace, and records the Mixpost post UUID in `social_posts`. TikTok is skipped until a TikTok account ID is configured and direct-post/draft behavior is verified.

For local scripts, keep `DATABASE_URL` pointed at the host database, usually `localhost:5432`. Docker services build their internal database URL from `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD`.

With `PEPTIDECHECK_AUTO_PUBLISH_SAFE_CLAIMS=true`, the autopilot can publish only low/medium-risk A/B/C claims with usable evidence and eligible verdicts. High-risk claims remain blocked from automatic publication.
