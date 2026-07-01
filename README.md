# PeptideCheck

PeptideCheck is a self-hosted evidence-first peptide fact-checking media engine for `peptidefactchecks.com`.

This repository implements the Phase 1 foundation from the PRD:

- Postgres + pgvector schema with review gates, audit tables, affiliate tracking, and public page views.
- Directus admin surface over the application tables.
- Astro public website for peptide, claim, vendor, methodology, disclosure, affiliate redirect, newsletter, and workflow API routes.
- n8n workflow exports for dry-run ingestion, evidence checking, content generation, rendering, publishing, analytics, and error handling.
- Remotion/FFmpeg video worker for 1080x1920 fact-check video rendering.
- Docker Compose stack for local/self-hosted operation.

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
```

## Import n8n Workflows

Workflow exports live in `automation/n8n/workflows`. Import them from the n8n UI, then set credentials and activate only after a dry run.

