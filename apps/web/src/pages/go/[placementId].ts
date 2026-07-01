import type {APIRoute} from "astro";
import {query} from "../../lib/db";

export const prerender = process.env.PEPTIDECHECK_STATIC_SITE === "1";

export const getStaticPaths = process.env.PEPTIDECHECK_STATIC_SITE === "1" ? () => [] : undefined;

export const GET: APIRoute = async ({params, request, clientAddress}) => {
  const placementId = params.placementId;
  if (!placementId) return new Response("Missing placement", {status: 400});

  try {
    const placement = await query<{
      id: string;
      vendor_id: string;
      content_id: string | null;
      claim_id: string | null;
      destination_url: string;
      campaign: string | null;
    }>(
      `
        SELECT id, vendor_id, content_id, claim_id, destination_url, campaign
        FROM affiliate_placements
        WHERE id = $1 AND status = 'published' AND compliance_status = 'approved'
      `,
      [placementId],
    );

    const row = placement.rows[0];
    if (!row) return Response.redirect(new URL("/disclosures", request.url), 302);

    const ipHash = clientAddress
      ? await crypto.subtle.digest("SHA-256", new TextEncoder().encode(clientAddress)).then((buffer) =>
          Array.from(new Uint8Array(buffer))
            .map((byte) => byte.toString(16).padStart(2, "0"))
            .join(""),
        )
      : null;

    await query(
      `
        INSERT INTO affiliate_clicks (
          placement_id, vendor_id, content_id, claim_id, page_url, destination_url,
          campaign, referrer, user_agent, ip_hash
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `,
      [
        row.id,
        row.vendor_id,
        row.content_id,
        row.claim_id,
        request.headers.get("referer"),
        row.destination_url,
        row.campaign,
        request.headers.get("referer"),
        request.headers.get("user-agent"),
        ipHash,
      ],
    );

    return Response.redirect(row.destination_url, 302);
  } catch (error) {
    console.error(error);
    return Response.redirect(new URL("/disclosures", request.url), 302);
  }
};
