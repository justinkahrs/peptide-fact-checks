import {tryQuery} from "./db";
import {fallbackClaims, fallbackPeptides, fallbackVendors} from "./fallback";

export type PublicClaim = (typeof fallbackClaims)[number];
export type PublicPeptide = (typeof fallbackPeptides)[number];
export type PublicVendor = (typeof fallbackVendors)[number];

export const getPublishedClaims = async (): Promise<PublicClaim[]> => {
  const result = await tryQuery<PublicClaim>(
    "SELECT * FROM public_claim_pages ORDER BY last_reviewed DESC, slug ASC LIMIT 100",
  );
  return result?.rows.length ? result.rows : fallbackClaims;
};

export const getClaimBySlug = async (slug: string): Promise<PublicClaim | null> => {
  const result = await tryQuery<PublicClaim>("SELECT * FROM public_claim_pages WHERE slug = $1", [
    slug,
  ]);
  return result?.rows[0] ?? fallbackClaims.find((claim) => claim.slug === slug) ?? null;
};

export const getPeptides = async (): Promise<PublicPeptide[]> => {
  const result = await tryQuery<PublicPeptide>(
    "SELECT * FROM public_peptide_pages ORDER BY name ASC LIMIT 100",
  );
  return result?.rows.length ? result.rows : fallbackPeptides;
};

export const getPeptideBySlug = async (slug: string): Promise<PublicPeptide | null> => {
  const result = await tryQuery<PublicPeptide>(
    "SELECT * FROM public_peptide_pages WHERE slug = $1",
    [slug],
  );
  return result?.rows[0] ?? fallbackPeptides.find((peptide) => peptide.slug === slug) ?? null;
};

export const getClaimsForPeptide = async (peptideSlug: string): Promise<PublicClaim[]> => {
  const result = await tryQuery<PublicClaim>(
    "SELECT * FROM public_claim_pages WHERE peptide_slug = $1 ORDER BY last_reviewed DESC",
    [peptideSlug],
  );
  const fallback = fallbackClaims.filter((claim) => claim.peptide_slug === peptideSlug);
  return result?.rows.length ? result.rows : fallback;
};

export const getVendors = async (): Promise<PublicVendor[]> => {
  const result = await tryQuery<PublicVendor>(
    "SELECT * FROM public_vendor_pages ORDER BY editorial_score DESC NULLS LAST, name ASC LIMIT 100",
  );
  return result?.rows.length ? result.rows : fallbackVendors;
};

export const getVendorBySlug = async (slug: string): Promise<PublicVendor | null> => {
  const result = await tryQuery<PublicVendor>("SELECT * FROM public_vendor_pages WHERE slug = $1", [
    slug,
  ]);
  return result?.rows[0] ?? fallbackVendors.find((vendor) => vendor.slug === slug) ?? null;
};

export const getReviewQueue = async () => {
  const result = await tryQuery(
    "SELECT * FROM review_queue ORDER BY updated_at DESC LIMIT 100",
  );
  return result?.rows ?? [];
};

