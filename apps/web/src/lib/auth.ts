import type {APIContext} from "astro";

export const requireWorkflowAuth = (context: APIContext) => {
  const expected = process.env.WORKFLOW_API_KEY;
  if (!expected) return true;

  const header = context.request.headers.get("authorization");
  const apiKey = context.request.headers.get("x-api-key");
  const bearer = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;

  return apiKey === expected || bearer === expected;
};

export const unauthorized = () =>
  new Response(JSON.stringify({error: "Unauthorized"}), {
    status: 401,
    headers: {"content-type": "application/json"},
  });

