# Peptide Fact Checks

Peptide Fact Checks is a self-hosted evidence-first peptide fact-checking media engine for `peptidefactchecks.com`.

This repository implements the Phase 1 foundation from the PRD:

- Postgres + pgvector schema with review gates, audit tables, affiliate tracking, and public page views.
- Directus admin surface over the application tables.
- Astro static public website for peptide, claim, vendor/resource, research note, methodology, disclosure, affiliate redirect, newsletter, and workflow API routes.
- n8n workflow exports for dry-run ingestion, PubMed/ClinicalTrials.gov source discovery, evidence checking, content generation, static content publishing, rendering, Mixpost drafts, analytics, and error handling.
- Remotion/FFmpeg video worker for 1080x1920 fact-check video rendering.
- Docker Compose stack for local/self-hosted operation.

The operating model is intentionally split: Postgres/Directus/n8n power research, review, and internal workflow state, while public website content is exported into `apps/web/src/content/public-data.json`. Merging that static content file to `main` lets Vercel deploy a fully static site without the public web runtime reading directly from Postgres.

## Quick Start

```bash
cp .env.example .env
npm install
npm run build
docker compose up -d postgres redis minio web video-worker directus n8n
```

Apply seed data to an already-running database:

```bash
npm run db:migrate
npm run db:seed
```

`DATABASE_URL` is for host-run scripts and should usually point at `localhost:5432`. Docker services use the Compose `postgres` hostname internally.

Local services:

- Public site: http://localhost:4321
- Directus: http://localhost:8055
- n8n: http://localhost:5678
- Video worker: http://localhost:4100/health
- MinIO console: http://localhost:9001

Optional profiles:

```bash
docker compose --profile analytics up -d umami
docker compose --profile mixpost up -d mixpost
docker compose --profile edge up -d caddy
```

## External Account Prerequisites

Instagram and TikTok publishing are intentionally draft/sandbox-first. Configure Meta Business, Instagram publishing permissions, TikTok developer app review, and Mixpost services before enabling production scheduling.

## Development Commands

```bash
npm run dev:web
npm run dev:video
npm run test
npm run typecheck
npm run content:export-static
npm run build:vercel
```

`npm run build:vercel` uses `PEPTIDECHECK_STATIC_SITE=1`, packages only public static pages into `.vercel/output/static`, and removes internal `/api` and `/admin` output. The normal web build remains server-mode for the self-hosted workflow API.

## Import n8n Workflows

Workflow exports live in `automation/n8n/workflows`. Import them from the n8n UI, then set credentials and activate only after a dry run.

Use `02-daily-source-discovery.json` to discover PubMed and ClinicalTrials.gov records for the MVP peptide list plus emerging peptide candidates. Use `03-evidence-checker.json` to retrieve candidate evidence for a claim from PubMed ESearch/ESummary, ClinicalTrials.gov API v2, and known regulatory records; the API stores linked evidence as pending review and applies a provisional deterministic grade. Use `08-research-autopilot.json` to run scheduled discovery, new peptide detection, claim extraction, evidence checks, content draft generation, and review gating. Use `07-static-content-publisher.json` after approval or safe auto-publication to export the public content bundle, commit it to a new GitHub branch, and open a PR for static deployment. Use `11-social-mixpost-publisher.json` to render approved Instagram reel drafts, upload media to the Peptide Fact Checks Mixpost workspace, create Mixpost drafts, and record the returned Mixpost UUID in `social_posts`.

Research autopilot runs with `PEPTIDECHECK_AUTO_PUBLISH_SAFE_CLAIMS=true`. It can publish only low/medium-risk checked claims with usable evidence, A/B/C grades, and eligible verdicts; higher-risk claims still go to manual review.
