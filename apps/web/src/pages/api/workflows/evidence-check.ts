import type {APIRoute} from "astro";
import {z} from "zod";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {json, readJson} from "../../../lib/http";
import {logWorkflowRun, runEvidenceCheck} from "../../../lib/workflow-store";

const schema = z.object({
  claimId: z.string().uuid(),
});

export const POST: APIRoute = async (context) => {
  if (!requireWorkflowAuth(context)) return unauthorized();

  try {
    const {claimId} = schema.parse(await readJson<unknown>(context.request));
    const result = await runEvidenceCheck(claimId);

    await logWorkflowRun("evidence-checker", "success", {
      recordsProcessed: result.evidence.length,
      claimId,
      grade: result.grade.evidenceGrade,
    });

    return json({ok: true, ...result});
  } catch (error) {
    await logWorkflowRun("evidence-checker", "failed", {
      error: error instanceof Error ? error.message : String(error),
    }).catch(() => undefined);

    return json({ok: false, error: error instanceof Error ? error.message : String(error)}, {status: 500});
  }
};

