# AGENTS.md

This file is the handoff guide for future agents working on Peptide Fact Checks.
Read it before changing code, workflows, deployment settings, data pipelines, or
generated content.

## Product Identity

- Public product name: Peptide Fact Checks.
- Canonical domain: `https://peptidefactchecks.com`.
- Repository: `justinkahrs/peptide-fact-checks`.
- The old internal package naming still uses `peptidecheck` in npm workspace
  names and some Compose defaults. Do not rename packages casually. User-facing
  copy should say Peptide Fact Checks.
- The project is a US-first, English-first, evidence-first peptide fact-checking
  media engine. It must avoid dosing guidance, self-administration protocols,
  personalized medical advice, unsafe certainty language, and undisclosed
  affiliate links.

## Core Operating Model

There are two deliberately separate runtime surfaces:

1. Internal research and workflow system
   - Runs on the VPS.
   - Uses Postgres, workflow API routes, n8n, video worker, and optionally
     Directus/Mixpost.
   - Owns ingestion, dedupe, claim extraction, evidence retrieval, grading,
     review gates, content drafts, video render requests, and static exports.

2. Public website
   - Deployed to Vercel as a fully static Astro site.
   - Reads only `apps/web/src/content/public-data.json`.
   - Must not require a direct Postgres connection at public request time.
   - Vercel build command is `npm run build:vercel`.

The correct publish path is:

```text
VPS/n8n -> workflow API -> Postgres -> static export bundle
       -> n8n GitHub PR -> GitHub CI -> auto-merge -> Vercel deploy
```

Do not replace this with a direct database-backed public website unless the user
explicitly changes the architecture.

## Current Deployment State

Current as of 2026-07-01. Verify before making production changes.

- VPS host alias: `ssh senna-infra`.
- Peptide project path on VPS: `~/Projects/peptide-fact-checker`.
- VPS Compose file: `docker-compose.vps.yml`.
- VPS database override: `docker-compose.shared-postgres.yml`. Production uses
  the shared Senna pgvector server on the external `infra_data` network; the
  base `postgres` service is retained only behind the `legacy-postgres` profile
  for local/rollback use.
- VPS Compose project name: `peptidefactchecks`.
- Peptide containers are intentionally isolated from existing Senna Automation
  workloads:
  - `peptidefactchecks-postgres-1`
  - `peptidefactchecks-redis-1`
  - `peptidefactchecks-web-1`
  - `peptidefactchecks-video-worker-1`
- The Peptide web container is attached to external Docker network
  `proxy_network` with aliases:
  - `peptide-fact-checks-web`
  - `peptidefactchecks-web`
- Shared Senna n8n is used for the active scheduled automation because it
  already has the GitHub credential and Mixpost connectivity. Do not interfere
  with unrelated Senna Automation workflows.
- Shared n8n workflows to know:
  - `pfc10remoteautopilotpr`: active scheduled parent. Runs every six hours,
    calls the remote Peptide workflow API, and creates a static content PR only
    when new safe claims are published.
  - `pfc09staticcontentprtool`: active child/tool workflow. It receives a static
    bundle and uses the existing n8n GitHub credential named `GitHub account` to
    create a branch, commit, and PR.
  - `pfc07staticpublisher`: should remain inactive after manual one-off runs to
    avoid duplicate daily PRs.
- Mixpost target: `mixpost.senna-automation.com`.
- Instagram has been connected by the user in Mixpost. TikTok should remain
  draft/sandbox-first until app review/direct-post eligibility is confirmed.

Useful VPS commands:

```bash
ssh senna-infra
cd ~/Projects/peptide-fact-checker
docker compose -f docker-compose.vps.yml -f docker-compose.shared-postgres.yml --env-file .env -p peptidefactchecks ps
docker compose -f docker-compose.vps.yml -f docker-compose.shared-postgres.yml --env-file .env -p peptidefactchecks logs --tail=100 web
docker compose -f docker-compose.vps.yml -f docker-compose.shared-postgres.yml --env-file .env -p peptidefactchecks up -d --build web video-worker
```

If you must inspect shared n8n, be surgical. The user has allowed restarting
n8n when needed, but do not modify existing Senna Automation workflows,
credentials, environment variables, or containers unless the user explicitly asks.

## Repository Map

- `apps/web`
  - Astro app.
  - Server-mode build is used on the VPS for workflow API routes.
  - Static build is used on Vercel for the public site.
  - Public pages read from `apps/web/src/content/public-data.json`.
  - Internal workflow API routes live under
    `apps/web/src/pages/api/workflows`.

- `packages/core`
  - Deterministic research pipeline logic.
  - Source discovery, claim extraction, compliance/risk flags, evidence
    retrieval, grading, and generated content templates.
  - Unit tests for source discovery, evidence retrieval, and pipeline behavior.

- `packages/database`
  - Postgres migrations and seed data.
  - `001_init.sql` defines tables, enums, constraints, and public views.
  - `001_mvp.sql` and `002_reviewed_evidence.sql` seed MVP content.

- `workers/video`
  - Remotion/FFmpeg video worker.
  - Exposes render behavior used by `/api/workflows/render-request`.
  - Creates 1080x1920 vertical fact-check video assets.

- `automation/n8n`
  - Exported n8n workflow JSON.
  - README documents required environment variables and intended activation.

- `docs`
  - Operational docs for Directus, n8n, static content publishing, and launch
    tasks.

- `.github/workflows`
  - GitHub Actions for static content PR validation and auto-merge.

## Development Commands

Use Node 22 or newer.

```bash
npm install
npm run dev:web
npm run dev:video
npm run build
npm run test
npm run typecheck
npm run build:vercel
npm run content:export-static
```

Database commands:

```bash
npm run db:migrate
npm run db:seed
```

Local Docker stack:

```bash
cp .env.example .env
docker compose up -d postgres redis minio web video-worker directus n8n
```

Local services:

- Web: `http://localhost:4321`
- Directus: `http://localhost:8055`
- n8n: `http://localhost:5678`
- Video worker health: `http://localhost:4100/health`
- MinIO console: `http://localhost:9001`

Important environment rule:

- Host-run scripts use `DATABASE_URL`, usually pointing at `localhost:5432`.
- Docker services build their internal Postgres URL from `POSTGRES_DB`,
  `POSTGRES_USER`, and `POSTGRES_PASSWORD`, using the Compose service hostname
  `postgres`.

## Secrets And Git Hygiene

- Never commit `.env`.
- Use `.env.example` only for non-secret placeholders.
- Treat any secret ever pushed to Git history as compromised and rotate it.
- Do not paste real API tokens, GitHub tokens, Mixpost tokens, database
  passwords, Directus secrets, n8n encryption keys, or OAuth client secrets into
  docs or commits.
- The n8n GitHub PR workflows use the shared n8n credential named
  `GitHub account`. They should not require a plaintext `GITHUB_TOKEN`
  environment variable.

## Public Site Architecture

Astro config:

- `apps/web/astro.config.mjs`
- `PEPTIDECHECK_STATIC_SITE=1` switches Astro to static output.
- Without `PEPTIDECHECK_STATIC_SITE=1`, the app builds in server mode using the
  Node adapter locally/VPS or Vercel adapter when `VERCEL=1`.

Public content source:

- `apps/web/src/lib/data.ts` imports and validates
  `apps/web/src/content/public-data.json`.
- `apps/web/src/lib/content-schema.ts` is the Zod schema for the public bundle.
- Public pages should use `apps/web/src/lib/data.ts`, not direct database calls.

Static Vercel build:

```bash
npm run build:vercel
```

This runs `@peptidecheck/web` static build, copies `apps/web/dist` into
`.vercel/output/static`, writes `.vercel/output/config.json`, and strips
internal `/api` and `/admin` output from the public artifact.

Do not make Vercel depend on Postgres. If public data is stale, fix the workflow
export and PR path.

## Public Routes

Expected public routes include:

- `/`
- `/peptides`
- `/peptides/[slug]`
- `/claims`
- `/claims/[slug]`
- `/vendors/[slug]`
- `/posts`
- `/posts/[slug]`
- `/best/peptide-testing-checklist`
- `/methodology`
- `/disclosures`
- `/privacy`
- `/terms`
- `/robots.txt`
- `/sitemap.xml`

Affiliate redirect route:

- `/go/[placementId]`
- Looks up a published and approved affiliate placement.
- Logs click metadata into `affiliate_clicks`.
- Redirects to `/disclosures` if placement is invalid, unpublished, or not
  compliance-approved.
- No undisclosed affiliate link should render publicly.

Newsletter route:

- `POST /api/newsletter`
- Stores or reactivates email in `newsletter_subscribers`.
- Redirects to the checklist lead magnet page.
- This endpoint is part of the app route tree. Be careful that static-only Vercel
  deployment may not support runtime newsletter writes unless separately wired.

## Workflow API

Workflow API routes live under `apps/web/src/pages/api/workflows`.
They are for the VPS/internal workflow system, not for the static Vercel site.

Authentication:

- `apps/web/src/lib/auth.ts`
- If `WORKFLOW_API_KEY` is set, requests must include either:
  - `x-api-key: <WORKFLOW_API_KEY>`
  - `Authorization: Bearer <WORKFLOW_API_KEY>`
- If `WORKFLOW_API_KEY` is missing, auth currently passes. That is acceptable for
  local development only.

Routes:

- `POST /api/workflows/manual-source`
  - Body: source payload with `title`, optional `url`, `body`, `platform`,
    `sourceType`, optional `author`, optional `publishedAt`, optional
    `metadata`.
  - Empty body uses the Tesamorelin dry-run source.
  - Inserts/dedupes a source and extracts claims.

- `POST /api/workflows/source-discovery`
  - Body: optional `maxPerPeptide`, `includeEmergingPeptides`,
    `maxEmergingSources`.
  - Runs PubMed/ClinicalTrials.gov discovery and claim extraction.

- `POST /api/workflows/evidence-check`
  - Body: `{ "claimId": "<uuid>" }`.
  - Retrieves live PubMed, ClinicalTrials.gov, and known regulatory evidence,
    stores evidence items, links evidence to claim, applies provisional grade,
    and logs grade history.

- `POST /api/workflows/content-generate`
  - Body: `{ "claimId": "<uuid>" }`.
  - Generates website, Instagram, TikTok, and newsletter content drafts from
    stored claim/evidence/grade.

- `POST /api/workflows/research-autopilot`
  - Body: optional `maxPerPeptide`, `includeEmergingPeptides`,
    `maxEmergingSources`, `maxClaimsToCheck`, `generateDrafts`,
    `autoPublishSafeClaims`, `requestStaticExport`.
  - Runs discovery, extraction, evidence checks, draft generation, safe-claim
    automation gate, and returns `staticExportRecommended` when a static PR
    should be created.

- `GET /api/workflows/static-content-export`
  - Requires workflow auth.
  - Returns the validated public content bundle.
  - Returns 404 if `PEPTIDECHECK_STATIC_SITE=1`.

- `POST /api/workflows/render-request`
  - Body: `{ "contentId": "<uuid>" }`.
  - Calls `VIDEO_WORKER_URL/render`.
  - Stores a `content_assets` video row.

- `POST /api/workflows/publish-draft`
  - Body: `{ "contentId": "<uuid>", "mode": "dry_run" | "mixpost_draft" }`.
  - `dry_run` stores a local `social_posts` draft/status row.
  - `mixpost_draft` renders/uploads media as needed, creates a real Mixpost
    draft, and stores the Mixpost UUID/status in `social_posts`.

- `POST /api/workflows/social-publisher`
  - Body: optional `{ "platforms": ["instagram"], "limit": 3,
    "forceRender": false, "dryRun": false }`.
  - Selects approved social reel drafts that do not already have a Mixpost draft,
    renders video if needed, uploads media to Mixpost, creates Mixpost drafts,
    and records provider IDs/statuses back to Postgres.

- `POST /api/workflows/error`
  - Stores workflow errors in `alerts` and `workflow_runs`.

Every workflow route should call `logWorkflowRun` or otherwise preserve an audit
trail when changed.

## Research Pipeline

Source discovery:

- Implemented in `packages/core/src/source-discovery.ts`.
- Searches PubMed ESearch/ESummary and ClinicalTrials.gov API v2.
- Runs over `MVP_PEPTIDES` plus approved/draft peptides loaded from Postgres.
- Can discover emerging peptide candidates from broad peptide research searches.
- Emerging candidate extraction uses name patterns, slugification, stop words,
  and inferred categories/common claims.
- External requests are throttled and retried for 429/503 responses.
- User agent identifies Peptide Fact Checks.

Claim extraction:

- Implemented in `packages/core/src/pipeline.ts`.
- `detectPeptides` matches peptide names and aliases in source title/body.
- `extractClaims` infers outcome, claim type, risk flags, and risk level.
- Claims are atomic and tied to a peptide slug.
- Existing published claims should not have core review fields overwritten by
  repeated ingestion.

Evidence retrieval:

- Implemented in `packages/core/src/evidence-retrieval.ts`.
- Uses targeted PubMed search, broad fallback PubMed search, ClinicalTrials.gov
  search, and known regulatory evidence.
- Dedupe/rank evidence by URL, relevance, and quality.
- Filters weak candidates unless they are regulatory documents or meet relevance
  thresholds.
- If live retrieval fails or finds nothing, workflow code falls back to
  deterministic placeholder evidence from `retrieveEvidence`.
- Placeholder `search_log` evidence is not sufficient for public publication.

Grading:

- Implemented in `gradeEvidence` in `packages/core/src/pipeline.ts`.
- Deterministic provisional grading, not a final medical review.
- Grades: `A`, `B`, `C`, `D`, `F`, `R`.
- Verdict examples: `supported`, `promising_but_unproven`, `limited_evidence`,
  `mostly_animal_evidence`, `unsupported`, `misleading`, `risky`, `unknown`.
- FDA/regulatory approval in a narrow context can support an `A` only for that
  narrow context.
- General weight-loss, anti-aging, treatment, dosing, or self-use claims must
  not be generalized from narrow evidence.

Generated content:

- Implemented in `generateContent`.
- Produces:
  - website claim page/article body
  - Instagram reel script/caption
  - TikTok reel script/caption
  - newsletter brief
- Content must include cautious framing and must not include dosing guidance or
  personalized medical advice.
- Disclosure is required by default.

## Automation Review Gate

The automation gate lives in `apps/web/src/lib/workflow-store.ts`.

Automatically publishable claims must satisfy all of these:

- risk level is `low` or `medium`
- regulatory risk is `low` or `medium`
- no manual-review risk flags:
  - `dosing_or_route_claim`
  - `disease_treatment_claim`
  - `regulatory_claim`
  - `unsafe_certainty_language`
- at least one usable evidence item whose source type is not `search_log`
- grade is `A`, `B`, or `C`
- verdict is one of:
  - `supported`
  - `promising_but_unproven`
  - `limited_evidence`
- `autoPublishSafeClaims` is enabled

If the claim passes, the workflow:

- sets claim `status = 'published'`
- sets claim `publication_status = 'published'`
- sets `approved_by = 'research-autopilot'`
- sets `approved_at`, `published_at`, and `last_reviewed`
- approves linked evidence
- marks the peptide approved
- approves draft content for that claim

If the claim fails the gate, it goes to review, source check, or manual review.
High-risk claims must not auto-publish.

## Compliance Rules

These are product requirements, not optional copy preferences.

- No dosing guidance.
- No route, injection, cycle, stack, protocol, or self-administration guidance.
- No personalized medical advice.
- No disease-treatment claims without human approval.
- No claims that imply FDA approval, legality, or regulatory safety unless
  explicitly sourced and reviewed.
- No unsafe certainty phrases such as guaranteed, miracle, no side effects, or
  safe and effective in unsupported contexts.
- No high-risk or critical claim auto-publishing.
- No vendor accusation or recommendation without documented review.
- No affiliate placement can be approved, scheduled, published, or rendered
  without required disclosure text.
- Public claims require grade, verdict, approved reviewer/workflow metadata,
  last-reviewed date, and evidence.

Compliance helpers:

- `packages/core/src/compliance.ts`
- `detectRiskFlags`
- `riskLevelForFlags`
- `publishBlocksForClaim`

Database hard gates:

- `claims.public_claim_requires_review`
- `claims.high_risk_claim_requires_approval`
- `content_drafts.content_disclosure_gate`
- `affiliate_placements.affiliate_disclosure_gate`

## Database Model

The source of truth for internal workflow state is Postgres.

Extensions:

- `pgcrypto`
- `pg_trgm`
- `vector`

Core enums include:

- `evidence_grade`
- `verdict_label`
- `claim_type`
- `risk_level`
- `publication_status`
- `review_status`
- `source_status`
- `source_credibility`
- `evidence_source_type`
- `platform_target`
- `content_type`
- `content_status`
- `vendor_risk_label`
- `compliance_status`
- `alert_status`
- `workflow_status`

Core tables:

- `peptides`
- `source_feeds`
- `source_blocks`
- `sources`
- `claims`
- `claim_sources`
- `evidence_items`
- `claim_evidence`
- `grade_history`
- `vendors`
- `vendor_snapshots`
- `content_drafts`
- `content_assets`
- `social_posts`
- `affiliate_placements`
- `affiliate_clicks`
- `newsletter_subscribers`
- `alerts`
- `workflow_runs`

Important views:

- `review_queue`
  - Internal review queue ordered by risk and recency.
- `public_claim_pages`
  - Published claims with evidence JSON for static export.
- `public_peptide_pages`
  - Approved/published peptides plus published claim counts.
- `public_vendor_pages`
  - Published vendors/resources for public export.
- `public_recommendable_vendors`
  - Published, not disabled, not high/critical risk, not avoid-until-reviewed.
- `content_ready_for_render`
  - Approved reel scripts for video rendering.
- `affiliate_revenue_report`
  - Click aggregation by vendor, campaign, and day.

When adding schema:

- Prefer migrations over ad hoc SQL.
- Preserve hard gates.
- Add tests or validation when schema impacts public export, workflow logic, or
  compliance behavior.
- Avoid manual DB edits that bypass constraints unless the user explicitly asks
  and you document exactly what changed.

## Static Content Export

Static export code:

- `apps/web/src/lib/static-export.ts`
- `scripts/export-static-content.ts`

The exported bundle has:

- `version`
- `generated_at`
- `disclosure`
- `peptides`
- `claims`
- `vendors`
- `articles`

The bundle is validated by `publicContentBundleSchema`.

Export source views:

- `public_peptide_pages`
- `public_claim_pages`
- `public_vendor_pages`
- approved/published website `content_drafts`

Local export:

```bash
npm run content:export-static
```

Workflow export:

```text
GET /api/workflows/static-content-export
```

Static export should be created from the database, not hand-written. If the
generated public JSON is wrong, fix:

- source discovery
- evidence retrieval
- grading/review gate
- content draft generation
- static export normalization
- seed data

Only manually edit `apps/web/src/content/public-data.json` for deliberate test
fixtures or emergency correction, and document why.

## n8n Workflows

Workflow exports live in `automation/n8n/workflows`.

Primary workflow files:

- `01-manual-source-to-draft.json`
  - Manual dry-run source to claim, evidence, content, render, and Mixpost draft
    simulation.
- `02-daily-source-discovery.json`
  - Scheduled PubMed and ClinicalTrials.gov discovery.
- `03-evidence-checker.json`
  - Claim evidence retrieval and grading trigger.
- `04-content-generator.json`
  - Approved/checked claim to article/social draft generation.
- `05-publishing.json`
  - Approved content to CMS/Mixpost draft path.
- `06-analytics-and-alerts.json`
  - Analytics and alert shell.
- `07-static-content-publisher.json`
  - Manual/scheduled static export, GitHub branch, commit, and PR creation.
  - Should not remain scheduled while `10` is active.
- `08-research-autopilot.json`
  - Local/full scheduled discovery, evidence, content, and review gate loop.
- `09-static-content-pr-tool.json`
  - Shared Senna n8n child workflow that only creates GitHub PRs from a passed
    static bundle.
- `10-remote-research-autopilot-and-pr.json`
  - Active shared-VPS parent workflow. Calls remote Peptide API, requests export
    when new safe claims are published, and calls `09`.
- `11-social-mixpost-publisher.json`
  - Scheduled/manual social publisher. Calls the Peptide social publisher
    endpoint to create real Mixpost drafts in the Peptide Fact Checks workspace.
  - Default platform is Instagram. TikTok should remain skipped until a TikTok
    account ID is configured and direct-post/draft behavior is verified.
- `99-error-handler.json`
  - Shared error logger endpoint.

Required n8n environment variables are documented in `automation/n8n/README.md`.
The shared Senna n8n path uses these important Peptide variables:

- `PEPTIDEFACTCHECKS_WORKFLOW_API_BASE_URL`
- `PEPTIDEFACTCHECKS_WORKFLOW_API_KEY`
- `PEPTIDECHECK_DISCOVERY_LIMIT`
- `PEPTIDECHECK_DISCOVER_EMERGING_PEPTIDES`
- `PEPTIDECHECK_EMERGING_SOURCE_LIMIT`
- `PEPTIDECHECK_AUTOPILOT_CLAIM_LIMIT`
- `PEPTIDECHECK_AUTO_PUBLISH_SAFE_CLAIMS`

Local Peptide-only n8n may use:

- `WORKFLOW_API_BASE_URL`
- `WORKFLOW_API_KEY`

Activation rules:

- Run manually before activating schedules.
- Keep high-risk claims out of auto-publish.
- Keep TikTok in draft/sandbox until approval.
- Keep `07-static-content-publisher` inactive if `10` is active.
- Use the shared n8n GitHub credential rather than plaintext GitHub tokens.
- Do not edit unrelated Senna workflows.

## GitHub PR And Auto-Merge Flow

Future generated content PRs should:

- target `main`
- come from the same repository
- use branch prefix `peptide-fact-checks/content-`
- change exactly one file:
  - `apps/web/src/content/public-data.json`

CI workflow:

- `.github/workflows/static-content-pr-ci.yml`
- Runs only for same-repo, non-draft content PRs with the expected branch prefix.
- Confirms the PR is content-only.
- Validates JSON bundle shape and basic content integrity.
- Runs:
  - `npm run test`
  - `npm run typecheck`
  - `npm run build:vercel`

Auto-merge workflow:

- `.github/workflows/static-content-pr-automerge.yml`
- Triggered after successful CI workflow run or manual `workflow_dispatch`.
- Revalidates PR state, base branch, source repo, branch prefix, and changed file.
- Waits for all PR checks.
- Squash-merges and deletes the content branch.

If auto-merge does not happen:

1. Check PR files. If more than `public-data.json` changed, it is not eligible.
2. Check branch prefix.
3. Check CI logs.
4. Check whether another required Vercel/GitHub check is pending or failed.
5. Fix the generation source rather than patching around CI.

The first bootstrap PR was manually merged because it intentionally contained
full foundation changes. Future n8n PRs should be content-only.

## Mixpost And Social Publishing

Current MVP behavior is draft-first.

- Instagram is connected in Mixpost by the user.
- TikTok may require app review or direct-post eligibility. Treat TikTok as
  draft/sandbox unless the user confirms direct posting is approved.
- The Peptide Mixpost workspace UUID is
  `132d4acd-c248-4519-9952-6bfe4395c7ce`.
- The connected Peptide Instagram account ID is `9`, provider `instagram`,
  username `peptidefactchecks`.
- `publish-draft` with `mode: mixpost_draft` and `social-publisher` create real
  Mixpost drafts and record returned UUIDs.
- Social copy should come from `packages/core/src/social-copy.ts`. Do not add
  robotic workflow-level captions such as `claim check: evidence grade...`; the
  publisher refreshes claim-linked scripts/captions from the shared helper before
  sending drafts to Mixpost.
- Do not claim content was published to Instagram/TikTok unless the workflow
  actually created or scheduled the provider post and stored a published URL or
  provider status.

When implementing deeper Mixpost integration:

- Keep API tokens in environment or n8n credentials only.
- Store provider IDs in `social_posts.mixpost_post_id`.
- Store statuses and URLs in `social_posts.provider_status`,
  `social_posts.scheduled_at`, `social_posts.published_at`,
  `social_posts.published_url`.
- Preserve review/compliance gates before scheduling.

## Video Worker

Worker code lives in `workers/video`.

- Expected health route: `http://localhost:4100/health`.
- Render API is called by `/api/workflows/render-request`.
- Render output is stored as a `content_assets` row.
- Videos should be 1080x1920 vertical fact-check assets.
- `workers/video/src/render.ts` derives video props from the claim, grade, and
  linked evidence rows; do not rely on stale `content_drafts.script` copy for
  the rendered Reel.
- `workers/video/src/fact-check-video.tsx` is the Instagram-first evidence Reel
  template. Keep language consumer-facing: hook, exact claim, bottom line, what
  changes the answer, source trail, and compliance-safe CTA.
- On-screen content must remain caption-safe and compliant:
  - evidence grade
  - verdict
  - cautious source-grounded claim language
  - no dosing/protocol guidance

When changing the worker:

- Run `npm run dev:video` for local iteration.
- Run `npm run typecheck`.
- Render a sample before calling the work complete if behavior changed.

## Directus

Directus is the admin/review surface over the app tables.

- Local URL: `http://localhost:8055`.
- It is useful for CRUD, review queues, and internal workflow state.
- Public site content should still flow through static export and GitHub PRs.
- Do not rely on Directus as the live public content API for Vercel.

## Testing Expectations

For most code changes, run:

```bash
npm run test
npm run typecheck
```

For public website or static export changes, also run:

```bash
npm run build:vercel
```

For database changes:

```bash
npm run db:migrate
npm run db:seed
npm run test
```

For workflow/API changes, test the relevant endpoint locally or on the VPS with
workflow auth. Example shape:

```bash
curl -sS \
  -H "x-api-key: $WORKFLOW_API_KEY" \
  -H "content-type: application/json" \
  -X POST \
  "$WORKFLOW_API_BASE_URL/api/workflows/research-autopilot" \
  -d '{"maxPerPeptide":1,"maxClaimsToCheck":2,"requestStaticExport":true}'
```

Do not run high-volume discovery against external APIs unnecessarily. Use low
limits while debugging.

## Common Tasks

Add or improve source discovery:

1. Change `packages/core/src/source-discovery.ts`.
2. Add/update tests in `packages/core/src/source-discovery.test.ts`.
3. Keep API throttling/retry behavior.
4. Make source metadata explicit enough for downstream claim extraction.

Add or improve evidence retrieval:

1. Change `packages/core/src/evidence-retrieval.ts`.
2. Add/update tests in `packages/core/src/evidence-retrieval.test.ts`.
3. Ensure evidence summaries are source-grounded.
4. Avoid fabricating study details.
5. Preserve fallback behavior for external API failures.

Change grading or compliance:

1. Update `packages/core/src/pipeline.ts` and/or
   `packages/core/src/compliance.ts`.
2. Add tests for safe, borderline, and blocked claims.
3. Confirm high-risk claims do not auto-publish.
4. Confirm placeholder evidence does not publish.

Change public copy or SEO:

1. Edit Astro pages/components under `apps/web/src`.
2. Keep product name as Peptide Fact Checks.
3. Avoid marketing claims that outrun evidence.
4. Run `npm run build:vercel`.

Change generated content format:

1. Update `generateContent` and/or static export article construction.
2. Ensure disclosures remain present.
3. Ensure source trail only includes stored evidence.
4. Validate generated JSON with CI/build.

Create a content update PR manually:

1. Ensure VPS/internal DB has intended approved content.
2. Run static export endpoint or `npm run content:export-static`.
3. Commit only `apps/web/src/content/public-data.json`.
4. Use branch prefix `peptide-fact-checks/content-`.
5. Open PR to `main`.
6. Let CI and auto-merge handle it.

Deploy VPS code:

1. Push changes to GitHub.
2. SSH to `senna-infra`.
3. Pull into `~/Projects/peptide-fact-checker`.
4. Rebuild only Peptide containers needed by the change.
5. Verify logs and health.

## Known Sharp Edges

- The public Vercel site is static; workflow API routes are not available there.
- `apps/web/src/content/public-data.json` is generated and can be large.
- GitHub auto-merge is intentionally strict and will reject non-content PRs.
- External PubMed/ClinicalTrials.gov calls can be rate-limited.
- Live evidence retrieval can fail; placeholder fallback evidence must not become
  public evidence for auto-publish.
- n8n workflow IDs and activation state can drift after imports. Verify in n8n
  before assuming current state.
- Shared n8n also runs Senna Automation. Avoid broad deletes, credential edits,
  database migrations, or environment changes there.
- Local npm workspace package names still say `peptidecheck`; that is internal.
- The previous accidental `.env` commit means agents should be especially
  conservative about secrets and history.

## Final Rule

When in doubt, preserve the architecture:

```text
research system on VPS -> reviewed/static export -> GitHub PR -> static Vercel site
```

Do not bypass review, compliance gates, static export validation, or GitHub PR
automation just to make a page update appear faster.
