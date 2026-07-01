import type {APIRoute} from "astro";
import {z} from "zod";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {query} from "../../../lib/db";
import {json, readJson} from "../../../lib/http";
import {logWorkflowRun} from "../../../lib/workflow-store";

const schema = z.object({
  contentId: z.string().uuid(),
});

export const POST: APIRoute = async (context) => {
  if (!requireWorkflowAuth(context)) return unauthorized();

  try {
    const {contentId} = schema.parse(await readJson<unknown>(context.request));
    const workerUrl = process.env.VIDEO_WORKER_URL ?? "http://localhost:4100";
    const response = await fetch(`${workerUrl}/render`, {
      method: "POST",
      headers: {"content-type": "application/json"},
      body: JSON.stringify({contentId}),
    });

    const payload = (await response.json()) as {
      ok: boolean;
      publicUrl?: string;
      outputPath?: string;
      error?: string;
    };

    await query(
      `
        INSERT INTO content_assets (content_id, asset_type, storage_url, public_url, mime_type, width, height, status, metadata)
        VALUES ($1, 'video', $2, $3, 'video/mp4', 1080, 1920, $4, $5)
      `,
      [
        contentId,
        payload.outputPath ?? null,
        payload.publicUrl ?? null,
        payload.ok ? "rendered" : "failed",
        JSON.stringify(payload),
      ],
    );

    await logWorkflowRun("video-render-request", payload.ok ? "success" : "partial_failure", {
      recordsProcessed: payload.ok ? 1 : 0,
      contentId,
      error: payload.error,
    });

    return json({ok: response.ok && payload.ok, contentId, render: payload}, {status: response.ok ? 200 : 502});
  } catch (error) {
    await logWorkflowRun("video-render-request", "failed", {
      error: error instanceof Error ? error.message : String(error),
    }).catch(() => undefined);

    return json({ok: false, error: error instanceof Error ? error.message : String(error)}, {status: 500});
  }
};

