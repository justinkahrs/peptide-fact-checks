import type {APIRoute} from "astro";
import {z} from "zod";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {json, readJson} from "../../../lib/http";
import {discoverSourcesAndExtractClaims, logWorkflowRun} from "../../../lib/workflow-store";

const schema = z
  .object({
    maxPerPeptide: z.number().int().min(1).max(25).optional(),
    includeEmergingPeptides: z.boolean().optional(),
    maxEmergingSources: z.number().int().min(1).max(100).optional(),
  })
  .optional();

export const POST: APIRoute = async (context) => {
  if (!requireWorkflowAuth(context)) return unauthorized();

  try {
    const payload = schema.parse(await readJson<unknown>(context.request).catch(() => undefined));
    const result = await discoverSourcesAndExtractClaims(payload ?? undefined);

    await logWorkflowRun("source-discovery", "success", {
      recordsProcessed: result.claimsProcessed,
      sourcesDiscovered: result.sourcesDiscovered,
    });

    return json(result);
  } catch (error) {
    await logWorkflowRun("source-discovery", "failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
};
