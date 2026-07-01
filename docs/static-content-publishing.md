# Static Content Publishing

Peptide Fact Checks uses Postgres, Directus, and n8n for internal research and review, but the public Astro site renders from a checked-in content bundle:

```text
apps/web/src/content/public-data.json
```

This keeps the public site fully static. Vercel only needs the repo contents at build time; it does not need a direct Postgres connection.

## Local Export

Run this after migrations, seed data, and review workflows have produced approved public content:

```bash
npm run content:export-static
```

The script calls the same static export code used by the workflow API and rewrites `apps/web/src/content/public-data.json`.

## Static Vercel Build

The Vercel command is:

```bash
npm run build:vercel
```

That command builds Astro with `PEPTIDECHECK_STATIC_SITE=1`, packages `.vercel/output/static`, and removes internal `/api` and `/admin` output from the public artifact. The normal Docker/web build still runs in server mode for workflow endpoints.

## Workflow Export

The endpoint below returns the validated public content bundle:

```text
GET /api/workflows/static-content-export
```

It requires the `x-api-key` header matching `WORKFLOW_API_KEY`.

## n8n PR Publisher

Import `automation/n8n/workflows/07-static-content-publisher.json` into n8n. Configure these environment variables in the Peptide Fact Checks n8n environment:

- `WORKFLOW_API_BASE_URL`
- `WORKFLOW_API_KEY`
- `GITHUB_OWNER` defaults to `justinkahrs`
- `GITHUB_REPO` defaults to `peptide-fact-checks`
- `GITHUB_BASE_BRANCH`
- `STATIC_CONTENT_BRANCH_PREFIX`
- `STATIC_CONTENT_PATH`

The GitHub API nodes use n8n's predefined `githubApi` credential named `GitHub account`, matching the Senna Automation blog PR workflow. The workflow does not read `GITHUB_TOKEN`; import it into an n8n instance where that credential exists, or reconnect the GitHub nodes to an equivalent credential after import.

The workflow also includes a `When Executed by Another Workflow` trigger. That path accepts either the raw static content bundle or `{ "bundle": ... }` and skips the API export step, so a parent workflow can generate or fetch the bundle elsewhere and reuse the shared n8n GitHub credential only for branch, commit, and PR creation.

For the shared Senna n8n instance, import `automation/n8n/workflows/09-static-content-pr-tool.json` when you only want the child PR-creation mechanism. It has no schedule and does not call the Peptide API; it expects the parent workflow to pass the static content bundle.

The active shared-VPS parent workflow is `automation/n8n/workflows/10-remote-research-autopilot-and-pr.json`. It runs every six hours, calls the remote Peptide API through `PEPTIDEFACTCHECKS_WORKFLOW_API_BASE_URL`, and calls the PR tool only when the autopilot publishes new safe claims. `07-static-content-publisher.json` is useful for manual one-off PR creation, but should not remain scheduled while an open content PR is waiting to merge.

Social draft publishing is separate from static content publishing. `automation/n8n/workflows/11-social-mixpost-publisher.json` calls the workflow API to refresh approved Reel copy, render Instagram-first evidence videos, upload the rendered media to Mixpost, and create Mixpost drafts in the Peptide Fact Checks workspace. It does not create GitHub PRs.

The workflow:

1. Exports approved public content from the app API.
2. Creates a new GitHub branch from `main`.
3. Compares the exported bundle to the current checked-in bundle.
4. Commits `apps/web/src/content/public-data.json` only when content changed.
5. Opens a PR for review and merge.

## Activation Rule

Keep this workflow manual or webhook-triggered until the review gates are trusted. It should run after claims and content drafts are approved, not directly after raw source ingestion.
