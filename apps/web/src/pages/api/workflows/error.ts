import type {APIRoute} from "astro";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {query} from "../../../lib/db";
import {json, readJson} from "../../../lib/http";
import {logWorkflowRun} from "../../../lib/workflow-store";

export const POST: APIRoute = async (context) => {
  if (!requireWorkflowAuth(context)) return unauthorized();

  const payload = await readJson<Record<string, unknown>>(context.request);
  const summary = String(payload.error ?? payload.message ?? "Workflow error");
  const workflow = String(payload.workflow ?? "unknown-workflow");

  await query(
    `
      INSERT INTO alerts (entity_type, alert_type, severity, summary, metadata)
      VALUES ('workflow', 'workflow_error', 'high', $1, $2)
    `,
    [summary, JSON.stringify(payload)],
  ).catch(() => undefined);

  await logWorkflowRun(workflow, "failed", {
    error: summary,
    payload,
  }).catch(() => undefined);

  return json({ok: true});
};

