import type {APIRoute} from "astro";
import {z} from "zod";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {json, readJson} from "../../../lib/http";
import {logWorkflowRun} from "../../../lib/workflow-store";
import {runSocialDraftPublisher} from "../../../lib/social-publisher";

const schema = z
  .object({
    platforms: z.array(z.enum(["instagram", "tiktok"])).default(["instagram"]),
    limit: z.number().int().min(1).max(25).default(1),
    forceRender: z.boolean().default(false),
    dryRun: z.boolean().default(false),
    contentIds: z.array(z.string().uuid()).max(25).optional(),
  })
  .optional();

export const POST: APIRoute = async (context) => {
  if (!requireWorkflowAuth(context)) return unauthorized();

  try {
    const payload = schema.parse(await readJson<unknown>(context.request).catch(() => undefined)) ?? {
      platforms: ["instagram" as const],
      limit: 1,
      forceRender: false,
      dryRun: false,
    };
    const result = await runSocialDraftPublisher(payload);

    await logWorkflowRun(result.ok ? "social-mixpost-publisher" : "social-mixpost-publisher", result.ok ? "success" : "partial_failure", {
      recordsProcessed: result.processed,
      created: result.created,
      skipped: result.skipped,
      failed: result.failed,
      posts: result.posts,
      dryRun: payload.dryRun,
    });

    return json(result, {status: result.ok ? 200 : 207});
  } catch (error) {
    await logWorkflowRun("social-mixpost-publisher", "failed", {
      error: error instanceof Error ? error.message : String(error),
    }).catch(() => undefined);

    return json({ok: false, error: error instanceof Error ? error.message : String(error)}, {status: 500});
  }
};
