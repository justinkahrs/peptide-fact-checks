import publicData from "../content/public-data.json";
import {
  publicContentBundleSchema,
  type PublicArticle,
  type PublicClaim,
  type PublicPeptide,
  type PublicVendor,
} from "./content-schema";

export type {PublicArticle, PublicClaim, PublicPeptide, PublicVendor};

const content = publicContentBundleSchema.parse(publicData);

const byNewestReviewed = <T extends {last_reviewed?: string | null; slug: string}>(left: T, right: T) =>
  String(right.last_reviewed ?? "").localeCompare(String(left.last_reviewed ?? "")) ||
  left.slug.localeCompare(right.slug);

export const getDisclosure = async () => content.disclosure;

export const getPublishedClaims = async (): Promise<PublicClaim[]> =>
  [...content.claims].sort(byNewestReviewed);

export const getClaimBySlug = async (slug: string): Promise<PublicClaim | null> => {
  return content.claims.find((claim) => claim.slug === slug) ?? null;
};

export const getPeptides = async (): Promise<PublicPeptide[]> =>
  [...content.peptides].sort((left, right) => left.name.localeCompare(right.name));

export const getPeptideBySlug = async (slug: string): Promise<PublicPeptide | null> => {
  return content.peptides.find((peptide) => peptide.slug === slug) ?? null;
};

export const getClaimsForPeptide = async (peptideSlug: string): Promise<PublicClaim[]> => {
  return content.claims
    .filter((claim) => claim.peptide_slug === peptideSlug)
    .sort(byNewestReviewed);
};

export const getVendors = async (): Promise<PublicVendor[]> =>
  [...content.vendors].sort(
    (left, right) =>
      (right.editorial_score ?? -1) - (left.editorial_score ?? -1) ||
      left.name.localeCompare(right.name),
  );

export const getVendorBySlug = async (slug: string): Promise<PublicVendor | null> => {
  return content.vendors.find((vendor) => vendor.slug === slug) ?? null;
};

export const getArticles = async (): Promise<PublicArticle[]> =>
  [...content.articles].sort(byNewestReviewed);

export const getArticleBySlug = async (slug: string): Promise<PublicArticle | null> =>
  content.articles.find((article) => article.slug === slug) ?? null;

export const getReviewQueue = async () => [];
