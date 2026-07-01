import type {APIRoute} from "astro";
import {z} from "zod";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {json, readJson} from "../../../lib/http";
import {logWorkflowRun, runResearchAutopilot} from "../../../lib/workflow-store";

const schema = z
  .object({
    maxPerPeptide: z.number().int().min(1).max(25).optional(),
    includeEmergingPeptides: z.boolean().optional(),
    maxEmergingSources: z.number().int().min(1).max(100).optional(),
    maxClaimsToCheck: z.number().int().min(1).max(100).optional(),
    generateDrafts: z.boolean().optional(),
    autoPublishSafeClaims: z.boolean().optional(),
    requestStaticExport: z.boolean().optional(),
  })
  .optional();

const envBoolean = (value: string | undefined, fallback: boolean) => {
  if (value == null || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
};

export const POST: APIRoute = async (context) => {
  if (!requireWorkflowAuth(context)) return unauthorized();

  try {
    const payload = schema.parse(await readJson<unknown>(context.request).catch(() => undefined));
    const result = await runResearchAutopilot({
      maxPerPeptide: payload?.maxPerPeptide,
      includeEmergingPeptides:
        payload?.includeEmergingPeptides ??
        envBoolean(process.env.PEPTIDECHECK_DISCOVER_EMERGING_PEPTIDES, true),
      maxEmergingSources:
        payload?.maxEmergingSources ?? Number(process.env.PEPTIDECHECK_EMERGING_SOURCE_LIMIT ?? 25),
      maxClaimsToCheck:
        payload?.maxClaimsToCheck ?? Number(process.env.PEPTIDECHECK_AUTOPILOT_CLAIM_LIMIT ?? 25),
      generateDrafts: payload?.generateDrafts ?? true,
      autoPublishSafeClaims:
        payload?.autoPublishSafeClaims ??
        envBoolean(process.env.PEPTIDECHECK_AUTO_PUBLISH_SAFE_CLAIMS, false),
      requestStaticExport: payload?.requestStaticExport ?? true,
    });

    await logWorkflowRun("research-autopilot", result.errors.length ? "partial_failure" : "success", {
      recordsProcessed: result.claimsChecked,
      sourcesDiscovered: result.discovery.sourcesDiscovered,
      claimsProcessed: result.discovery.claimsProcessed,
      publishedClaims: result.publishedClaims,
      readyForApproval: result.readyForApproval,
      needsManualReview: result.needsManualReview,
      notPublishable: result.notPublishable,
      errors: result.errors,
    });

    return json(result);
  } catch (error) {
    await logWorkflowRun("research-autopilot", "failed", {
      error: error instanceof Error ? error.message : String(error),
    }).catch(() => undefined);

    return json({ok: false, error: error instanceof Error ? error.message : String(error)}, {status: 500});
  }
};
