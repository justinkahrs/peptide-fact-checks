import type {APIRoute} from "astro";
import {z} from "zod";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {query} from "../../../lib/db";
import {json, readJson} from "../../../lib/http";
import {publishSingleSocialDraftToMixpost} from "../../../lib/social-publisher";
import {logWorkflowRun} from "../../../lib/workflow-store";

const schema = z.object({
  contentId: z.string().uuid(),
  mode: z.enum(["dry_run", "mixpost_draft"]).default("dry_run"),
});

export const POST: APIRoute = async (context) => {
  if (!requireWorkflowAuth(context)) return unauthorized();

  try {
    const {contentId, mode} = schema.parse(await readJson<unknown>(context.request));
    if (mode === "mixpost_draft") {
      const result = await publishSingleSocialDraftToMixpost(contentId);
      if (result.status === "skipped") {
        await logWorkflowRun("publishing-draft", "skipped", {
          recordsProcessed: 0,
          contentId,
          reason: result.reason,
        });

        return json({ok: true, contentId, providerStatus: "mixpost_draft_skipped", reason: result.reason});
      }

      await logWorkflowRun("publishing-draft", "success", {
        recordsProcessed: 1,
        contentId,
        socialPostId: result.socialPostId,
        mixpostPostId: result.postId,
        providerStatus: "mixpost_draft_created",
      });

      return json({
        ok: true,
        contentId,
        socialPostId: result.socialPostId,
        mixpostPostId: result.postId,
        draftUrl: result.draftUrl,
        mediaId: result.mediaId,
        providerStatus: "mixpost_draft_created",
      });
    }

    const content = await query<{
      id: string;
      platform: "instagram" | "tiktok" | "website" | "newsletter" | "mixpost";
      title: string | null;
      caption: string | null;
    }>("SELECT id, platform, title, caption FROM content_drafts WHERE id = $1", [contentId]);

    const row = content.rows[0];
    if (!row) throw new Error(`Content draft not found: ${contentId}`);

    const providerStatus = "dry_run_draft";
    const social = await query<{id: string}>(
      `
        INSERT INTO social_posts (content_id, platform, provider_status, metrics)
        VALUES ($1, $2, $3, $4)
        RETURNING id
      `,
      [
        contentId,
        row.platform === "instagram" || row.platform === "tiktok" ? row.platform : "mixpost",
        providerStatus,
        JSON.stringify({
          title: row.title,
          captionPreview: row.caption?.slice(0, 160),
          mixpostApiConfigured: Boolean(process.env.MIXPOST_API_TOKEN),
        }),
      ],
    );

    await logWorkflowRun("publishing-draft", "success", {
      recordsProcessed: 1,
      contentId,
      socialPostId: social.rows[0]!.id,
      providerStatus,
    });

    return json({ok: true, contentId, socialPostId: social.rows[0]!.id, providerStatus});
  } catch (error) {
    await logWorkflowRun("publishing-draft", "failed", {
      error: error instanceof Error ? error.message : String(error),
    }).catch(() => undefined);

    return json({ok: false, error: error instanceof Error ? error.message : String(error)}, {status: 500});
  }
};
