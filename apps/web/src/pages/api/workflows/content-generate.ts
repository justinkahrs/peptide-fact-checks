import type {APIRoute} from "astro";
import {z} from "zod";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {json, readJson} from "../../../lib/http";
import {generateContentDrafts, logWorkflowRun} from "../../../lib/workflow-store";

const schema = z.object({
  claimId: z.string().uuid(),
});

export const POST: APIRoute = async (context) => {
  if (!requireWorkflowAuth(context)) return unauthorized();

  try {
    const {claimId} = schema.parse(await readJson<unknown>(context.request));
    const result = await generateContentDrafts(claimId);

    await logWorkflowRun("content-generator", "success", {
      recordsProcessed: result.draftIds.length,
      claimId,
    });

    return json({ok: true, ...result});
  } catch (error) {
    await logWorkflowRun("content-generator", "failed", {
      error: error instanceof Error ? error.message : String(error),
    }).catch(() => undefined);

    return json({ok: false, error: error instanceof Error ? error.message : String(error)}, {status: 500});
  }
};

