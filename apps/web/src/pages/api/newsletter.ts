import type {APIRoute} from "astro";
import {query} from "../../lib/db";

export const POST: APIRoute = async ({request}) => {
  const contentType = request.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await request.json()
    : Object.fromEntries((await request.formData()).entries());

  const email = String(payload.email ?? "").trim().toLowerCase();
  const source = String(payload.source ?? "website");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return new Response("Invalid email", {status: 400});
  }

  try {
    await query(
      `
        INSERT INTO newsletter_subscribers (email, source, metadata)
        VALUES ($1, $2, '{"lead_magnet": "peptide-buyer-red-flag-checklist"}'::jsonb)
        ON CONFLICT (email) DO UPDATE SET status = 'active', source = EXCLUDED.source, updated_at = now()
      `,
      [email, source],
    );
  } catch (error) {
    console.error(error);
  }

  return Response.redirect(new URL("/best/peptide-testing-checklist?subscribed=1", request.url), 303);
};

