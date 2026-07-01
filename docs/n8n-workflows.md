# n8n Workflows

Import workflow JSON files from `automation/n8n/workflows`.

## Workflow Set

- `01-manual-source-to-draft.json`: manual source submission through claim, evidence, content, render, and Mixpost draft simulation.
- `02-daily-trend-detector.json`: scheduled ingestion shell for Reddit/RSS/vendor/blog sources.
- `03-evidence-checker.json`: claim evidence retrieval and grading trigger.
- `04-content-generator.json`: approved claim to article/social draft generation.
- `05-publishing.json`: approved content to CMS/Mixpost draft path.
- `06-analytics-and-alerts.json`: daily analytics summary and update alert shell.
- `99-error-handler.json`: shared error logger endpoint.

## Activation Rules

- Run every workflow manually first.
- Keep `AI_DRY_RUN=true` until prompts and citation checks are reviewed.
- Keep TikTok as draft/sandbox until platform approval is complete.
- Never activate automatic publishing for high-risk claims.

