# n8n Workflow Exports

Import these JSON files in n8n. They are built around HTTP API integration, scheduled task, database logging, and webhook/error-handler patterns.

Set these n8n environment variables:

- `WORKFLOW_API_BASE_URL=http://web:4321`
- `WORKFLOW_API_KEY=<same as .env WORKFLOW_API_KEY>`
- `VIDEO_WORKER_URL=http://video-worker:4100`
- `MIXPOST_API_URL=http://mixpost:80`
- `MIXPOST_API_TOKEN=<optional>`

Start with `01-manual-source-to-draft.json`; it exercises the Phase 1 dry-run path end to end.

