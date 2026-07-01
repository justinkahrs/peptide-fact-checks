import {z} from "zod";

const evidenceItemSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
  source_type: z.string().min(1),
  publication_date: z.string().nullable().optional(),
  summary: z.string().min(1),
  quality_score: z.number().int().min(0).max(100).nullable().optional(),
});

const claimSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  peptide_name: z.string().min(1),
  peptide_slug: z.string().min(1),
  claim_text: z.string().min(1),
  claim_type: z.string().min(1),
  outcome: z.string().nullable().optional(),
  population: z.string().nullable().optional(),
  evidence_grade: z.string().min(1),
  verdict: z.string().min(1),
  confidence_score: z.number().int().min(0).max(100).nullable().optional(),
  risk_level: z.string().min(1),
  regulatory_risk: z.string().min(1),
  last_reviewed: z.string().nullable(),
  published_at: z.string().nullable().optional(),
  reviewer_notes: z.string().min(1),
  evidence: z.array(evidenceItemSchema),
});

const peptideSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  aliases: z.array(z.string()),
  category: z.string().min(1),
  common_claims: z.array(z.string()),
  regulatory_notes: z.string().min(1),
  safety_notes: z.string().min(1),
  evidence_summary: z.string().min(1),
  status: z.string().min(1),
  last_reviewed: z.string().nullable(),
  published_claim_count: z.number().int().min(0),
});

const vendorSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  website: z.string().url().nullable().optional(),
  affiliate_status: z.string().min(1),
  sponsor_status: z.string().min(1),
  coa_available: z.boolean().nullable(),
  third_party_testing: z.boolean().nullable(),
  batch_testing: z.boolean().nullable(),
  public_claim_risk: z.string().min(1),
  regulatory_risk: z.string().min(1),
  risk_label: z.string().min(1),
  editorial_score: z.number().int().min(0).max(100).nullable(),
  last_reviewed: z.string().nullable(),
  reviewer_notes: z.string().min(1),
});

const articleSectionSchema = z.object({
  heading: z.string().min(1),
  body: z.string().min(1),
});

const articleSourceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
});

const articleSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.string().min(1),
  published_at: z.string().nullable(),
  last_reviewed: z.string().nullable(),
  related_claim_slugs: z.array(z.string()),
  related_peptide_slugs: z.array(z.string()),
  sections: z.array(articleSectionSchema).min(1),
  sources: z.array(articleSourceSchema),
});

export const publicContentBundleSchema = z.object({
  version: z.literal(1),
  generated_at: z.string().min(1),
  disclosure: z.string().min(1),
  peptides: z.array(peptideSchema),
  claims: z.array(claimSchema),
  vendors: z.array(vendorSchema),
  articles: z.array(articleSchema),
});

export type PublicContentBundle = z.infer<typeof publicContentBundleSchema>;
export type PublicClaim = PublicContentBundle["claims"][number];
export type PublicPeptide = PublicContentBundle["peptides"][number];
export type PublicVendor = PublicContentBundle["vendors"][number];
export type PublicArticle = PublicContentBundle["articles"][number];
