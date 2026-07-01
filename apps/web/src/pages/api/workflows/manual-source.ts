import type {APIRoute} from "astro";
import {z} from "zod";
import {BPC157_DRY_RUN_SOURCE, TESAMORELIN_DRY_RUN_SOURCE} from "@peptidecheck/core";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {json, readJson} from "../../../lib/http";
import {ingestSourceAndExtractClaims, logWorkflowRun} from "../../../lib/workflow-store";

const schema = z
  .object({
    title: z.string().min(3),
    url: z.string().url().optional(),
    body: z.string().min(10),
    platform: z.string().default("manual"),
    sourceType: z.string().default("manual_submission"),
    author: z.string().optional(),
    publishedAt: z.string().optional(),
    metadata: z.record(z.unknown()).optional(),
  })
  .optional();

const emptyObjectAsUndefined = (payload: unknown) =>
  payload &&
  typeof payload === "object" &&
  !Array.isArray(payload) &&
  Object.keys(payload).length === 0
    ? undefined
    : payload;

export const POST: APIRoute = async (context) => {
  if (!requireWorkflowAuth(context)) return unauthorized();

  try {
    const payload = await readJson<unknown>(context.request);
    const source = schema.parse(emptyObjectAsUndefined(payload)) ?? TESAMORELIN_DRY_RUN_SOURCE;
    const result = await ingestSourceAndExtractClaims(source);

    await logWorkflowRun("manual-source-to-claims", "success", {
      recordsProcessed: result.claims.length,
      sourceId: result.sourceId,
    });

    return json({ok: true, ...result});
  } catch (error) {
    await logWorkflowRun("manual-source-to-claims", "failed", {
      error: error instanceof Error ? error.message : String(error),
      fallbackSource: BPC157_DRY_RUN_SOURCE.title,
    }).catch(() => undefined);

    return json({ok: false, error: error instanceof Error ? error.message : String(error)}, {status: 500});
  }
};
