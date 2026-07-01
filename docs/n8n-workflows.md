# n8n Workflows

Import workflow JSON files from `automation/n8n/workflows`.

## Workflow Set

- `01-manual-source-to-draft.json`: manual source submission through claim, evidence, content, render, and Mixpost draft simulation.
- `02-daily-source-discovery.json`: scheduled PubMed and ClinicalTrials.gov discovery for MVP peptide research records.
- `03-evidence-checker.json`: claim evidence retrieval and grading trigger. It calls the web workflow API, which searches PubMed ESearch/ESummary, ClinicalTrials.gov API v2, and known regulatory records, then stores linked evidence as pending review before applying a provisional deterministic grade.
- `04-content-generator.json`: approved claim to article/social draft generation.
- `05-publishing.json`: approved content to CMS/Mixpost draft path.
- `06-analytics-and-alerts.json`: daily analytics summary and update alert shell.
- `07-static-content-publisher.json`: scheduled/manual approved database content export to `apps/web/src/content/public-data.json`, GitHub branch creation, and PR creation for static Vercel deploys.
- `08-research-autopilot.json`: scheduled discovery of known and emerging peptide sources, claim extraction, evidence retrieval, content draft generation, and conservative review gating.
- `11-social-mixpost-publisher.json`: scheduled/manual approved social draft publisher. It refreshes pending reel copy through the shared social-copy helper, renders Instagram-first evidence Reels, uploads media to the Peptide Fact Checks Mixpost workspace, creates Mixpost drafts, and records provider IDs back to Postgres.
- `99-error-handler.json`: shared error logger endpoint.

## Activation Rules

- Run every workflow manually first.
- Keep `AI_DRY_RUN=true` until prompts and citation checks are reviewed.
- Keep TikTok as draft/sandbox until platform approval is complete.
- Never activate automatic publishing for high-risk claims.
- Publish static site content through GitHub PRs after review approval instead of connecting the public web runtime to Postgres.
- Treat evidence-checker output as review candidates. It improves source discovery and grading triage, but high-risk claims still require human approval before public export.
- `PEPTIDECHECK_AUTO_PUBLISH_SAFE_CLAIMS=true` enables automatic publication only for low/medium-risk A/B/C claims with usable evidence and eligible verdicts. Risky claims still stay in the review queue.
- `11-social-mixpost-publisher.json` should run after content drafts are approved. It creates drafts only; it does not schedule or publish Instagram/TikTok posts.
