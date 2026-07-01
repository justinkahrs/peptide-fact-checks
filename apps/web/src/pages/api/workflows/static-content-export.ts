import type {APIRoute} from "astro";
import {requireWorkflowAuth, unauthorized} from "../../../lib/auth";
import {json} from "../../../lib/http";
import {buildStaticContentBundle} from "../../../lib/static-export";
import {logWorkflowRun} from "../../../lib/workflow-store";

export const GET: APIRoute = async (context) => {
  if (process.env.PEPTIDECHECK_STATIC_SITE === "1") {
    return new Response("Workflow API is not available on the static public site.", {status: 404});
  }

  if (!requireWorkflowAuth(context)) return unauthorized();

  try {
    const bundle = await buildStaticContentBundle();
    await logWorkflowRun("static-content-export", "success", {
      recordsProcessed: bundle.claims.length + bundle.peptides.length + bundle.articles.length,
      claims: bundle.claims.length,
      peptides: bundle.peptides.length,
      articles: bundle.articles.length,
    });

    return json(bundle);
  } catch (error) {
    await logWorkflowRun("static-content-export", "failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
};
