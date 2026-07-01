import {publicContentBundleSchema, type PublicContentBundle} from "./content-schema";
import {query} from "./db";

const DEFAULT_DISCLOSURE =
  "Disclosure: Some links may be affiliate links. Peptide Fact Checks may earn a commission if you use them. That does not affect evidence grades, verdicts, or vendor transparency notes.";

type ClaimExportRow = {
  id: string;
  slug: string;
  peptide_name: string;
  peptide_slug: string;
  claim_text: string;
  claim_type: string;
  outcome: string | null;
  population: string | null;
  evidence_grade: string;
  verdict: string;
  confidence_score: number | null;
  risk_level: string;
  regulatory_risk: string;
  last_reviewed: string | Date | null;
  published_at: string | Date | null;
  reviewer_notes: string | null;
  evidence: unknown;
};

type PeptideExportRow = {
  name: string;
  slug: string;
  aliases: string[] | null;
  category: string | null;
  common_claims: string[] | null;
  regulatory_notes: string | null;
  safety_notes: string | null;
  evidence_summary: string | null;
  status: string;
  last_reviewed: string | Date | null;
  published_claim_count: number | string | null;
};

type VendorExportRow = {
  slug: string;
  name: string;
  website: string | null;
  affiliate_status: string;
  sponsor_status: string;
  coa_available: boolean | null;
  third_party_testing: boolean | null;
  batch_testing: boolean | null;
  public_claim_risk: string;
  regulatory_risk: string;
  risk_label: string;
  editorial_score: number | null;
  last_reviewed: string | Date | null;
  reviewer_notes: string | null;
};

type ContentDraftExportRow = {
  id: string;
  title: string | null;
  description: string | null;
  article_body: string | null;
  published_at: string | Date | null;
  updated_at: string | Date | null;
  metadata: Record<string, unknown> | null;
  claim_slug: string | null;
  peptide_slug: string | null;
  claim_text: string | null;
  reviewer_notes: string | null;
  evidence_grade: string | null;
  verdict: string | null;
  claim_last_reviewed: string | Date | null;
};

const dateOnly = (value: string | Date | null | undefined) => {
  if (!value) {
    return null;
  }

  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
};

const isoDateTime = (value: string | Date | null | undefined) => {
  if (!value) {
    return null;
  }

  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const resourceOnlyVendorSlugs = new Set(["transparent-testing-lab-index", "coa-literacy-resource"]);

const publicPeptideStatus = (peptide: PeptideExportRow) => {
  if (Number(peptide.published_claim_count ?? 0) > 0 || peptide.status === "published") {
    return "Reviewed claim available";
  }

  return "Evidence watchlist";
};

const normalizeEvidence = (value: unknown) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => (item && typeof item === "object" ? item : null))
    .filter(Boolean)
    .map((item: any) => ({
      title: String(item.title ?? ""),
      url: String(item.url ?? ""),
      source_type: String(item.source_type ?? "search_log"),
      publication_date: dateOnly(item.publication_date ?? null),
      summary: String(item.summary ?? item.evidence_summary ?? ""),
      quality_score: item.quality_score == null ? null : Number(item.quality_score),
    }))
    .filter((item) => item.title && item.url && item.summary);
};

const sectionsFromMarkdown = (markdown: string) => {
  const sections: Array<{heading: string; body: string}> = [];
  let currentHeading = "Summary";
  let currentLines: string[] = [];

  const flush = () => {
    const body = currentLines.join(" ").replace(/\s+/g, " ").trim();
    if (body) {
      sections.push({heading: currentHeading, body});
    }
    currentLines = [];
  };

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    if (line.startsWith("#")) {
      flush();
      currentHeading = line.replace(/^#+\s*/, "").trim() || "Summary";
      continue;
    }
    if (!line.startsWith("- ")) {
      currentLines.push(line);
    }
  }

  flush();
  return sections.length ? sections : [{heading: "Summary", body: markdown.trim()}];
};

const articleFromClaim = (claim: PublicContentBundle["claims"][number]) => ({
  slug: `${claim.slug}-research-note`,
  title: `${claim.peptide_name}: what the evidence check says`,
  description: `A plain-English research note for the reviewed claim: ${claim.claim_text}`,
  category: "research note",
  published_at: claim.published_at ? dateOnly(claim.published_at) : claim.last_reviewed,
  last_reviewed: claim.last_reviewed,
  related_claim_slugs: [claim.slug],
  related_peptide_slugs: [claim.peptide_slug],
  sections: [
    {
      heading: "What was reviewed",
      body: claim.claim_text,
    },
    {
      heading: "What the evidence check says",
      body: claim.reviewer_notes,
    },
    {
      heading: "What this does not mean",
      body: "This note is educational. It does not provide dosing guidance, protocols, buying advice, or personalized medical advice.",
    },
  ],
  sources: claim.evidence.map((item) => ({title: item.title, url: item.url})),
});

const articleFromDraft = (
  draft: ContentDraftExportRow,
  relatedClaim?: PublicContentBundle["claims"][number],
) => {
  const slug =
    typeof draft.metadata?.slug === "string" && draft.metadata.slug
      ? draft.metadata.slug
      : draft.claim_slug
        ? `${draft.claim_slug}-research-note`
        : `post-${draft.id}`;

  return {
    slug,
    title: draft.title ?? "Peptide Fact Checks research note",
    description:
      draft.description ??
      (draft.claim_text
        ? `Research note for the reviewed claim: ${draft.claim_text}`
        : "Peptide Fact Checks research note generated from reviewed evidence records."),
    category: String(draft.metadata?.category ?? "research note"),
    published_at: dateOnly(draft.published_at ?? draft.updated_at),
    last_reviewed: dateOnly(draft.claim_last_reviewed ?? draft.updated_at),
    related_claim_slugs: draft.claim_slug ? [draft.claim_slug] : [],
    related_peptide_slugs: draft.peptide_slug ? [draft.peptide_slug] : [],
    sections: sectionsFromMarkdown(draft.article_body ?? ""),
    sources: relatedClaim?.evidence.map((item) => ({title: item.title, url: item.url})) ?? [],
  };
};

const dedupeArticlesBySlug = (articles: PublicContentBundle["articles"]) => {
  const bySlug = new Map<string, PublicContentBundle["articles"][number]>();

  for (const article of articles) {
    if (!bySlug.has(article.slug)) {
      bySlug.set(article.slug, article);
    }
  }

  return [...bySlug.values()];
};

export const buildStaticContentBundle = async (): Promise<PublicContentBundle> => {
  const [peptidesResult, claimsResult, vendorsResult, draftsResult] = await Promise.all([
    query<PeptideExportRow>(
      "SELECT * FROM public_peptide_pages ORDER BY name ASC LIMIT 500",
    ),
    query<ClaimExportRow>(
      "SELECT * FROM public_claim_pages ORDER BY last_reviewed DESC, slug ASC LIMIT 1000",
    ),
    query<VendorExportRow>(
      "SELECT * FROM public_vendor_pages ORDER BY editorial_score DESC NULLS LAST, name ASC LIMIT 500",
    ),
    query<ContentDraftExportRow>(
      `
        SELECT
          cd.id,
          cd.title,
          cd.description,
          cd.article_body,
          cd.published_at,
          cd.updated_at,
          cd.metadata,
          c.slug AS claim_slug,
          p.slug AS peptide_slug,
          c.claim_text,
          c.reviewer_notes,
          c.evidence_grade,
          c.verdict,
          c.last_reviewed AS claim_last_reviewed
        FROM content_drafts cd
        LEFT JOIN claims c ON c.id = cd.claim_id
        LEFT JOIN peptides p ON p.id = c.peptide_id
        WHERE
          cd.platform = 'website'
          AND cd.content_type IN ('seo_article', 'claim_page')
          AND cd.status IN ('approved', 'published')
          AND length(coalesce(cd.article_body, '')) > 0
        ORDER BY cd.updated_at DESC
        LIMIT 500
      `,
    ),
  ]);

  const claims = claimsResult.rows.map((claim) => ({
    id: claim.id,
    slug: claim.slug,
    peptide_name: claim.peptide_name,
    peptide_slug: claim.peptide_slug,
    claim_text: claim.claim_text,
    claim_type: claim.claim_type,
    outcome: claim.outcome,
    population: claim.population,
    evidence_grade: claim.evidence_grade,
    verdict: claim.verdict,
    confidence_score: claim.confidence_score,
    risk_level: claim.risk_level,
    regulatory_risk: claim.regulatory_risk,
    last_reviewed: dateOnly(claim.last_reviewed),
    published_at: isoDateTime(claim.published_at),
    reviewer_notes: claim.reviewer_notes ?? "Reviewed evidence is available on the source trail.",
    evidence: normalizeEvidence(claim.evidence),
  }));

  const claimsBySlug = new Map(claims.map((claim) => [claim.slug, claim]));
  const draftArticles = dedupeArticlesBySlug(
    draftsResult.rows.map((draft) =>
      articleFromDraft(draft, draft.claim_slug ? claimsBySlug.get(draft.claim_slug) : undefined),
    ),
  );
  const draftArticleSlugs = new Set(draftArticles.flatMap((article) => article.related_claim_slugs));
  const generatedClaimArticles = claims
    .filter((claim) => !draftArticleSlugs.has(claim.slug))
    .map(articleFromClaim);

  const bundle = {
    version: 1,
    generated_at: new Date().toISOString(),
    disclosure: process.env.PEPTIDECHECK_DISCLOSURE ?? DEFAULT_DISCLOSURE,
    peptides: peptidesResult.rows.map((peptide) => ({
      name: peptide.name,
      slug: peptide.slug,
      aliases: peptide.aliases ?? [],
      category: peptide.category ?? "research peptide",
      common_claims: peptide.common_claims ?? [],
      regulatory_notes: peptide.regulatory_notes ?? "Claims require regulatory-context review before publication.",
      safety_notes: peptide.safety_notes ?? "No dosing guidance, protocols, or personalized medical advice.",
      evidence_summary: peptide.evidence_summary ?? "Evidence profile pending public review.",
      status: publicPeptideStatus(peptide),
      last_reviewed: dateOnly(peptide.last_reviewed),
      published_claim_count: Number(peptide.published_claim_count ?? 0),
    })),
    claims,
    vendors: vendorsResult.rows.map((vendor) => ({
      slug: vendor.slug,
      name: vendor.name,
      website: resourceOnlyVendorSlugs.has(vendor.slug) ? null : vendor.website,
      affiliate_status: resourceOnlyVendorSlugs.has(vendor.slug)
        ? "no_affiliate_relationship"
        : vendor.affiliate_status,
      sponsor_status: resourceOnlyVendorSlugs.has(vendor.slug)
        ? "not_sponsored"
        : vendor.sponsor_status,
      coa_available: vendor.coa_available,
      third_party_testing: vendor.third_party_testing,
      batch_testing: vendor.batch_testing,
      public_claim_risk: vendor.public_claim_risk,
      regulatory_risk: vendor.regulatory_risk,
      risk_label: resourceOnlyVendorSlugs.has(vendor.slug) ? "resource_only" : vendor.risk_label,
      editorial_score: resourceOnlyVendorSlugs.has(vendor.slug) ? null : vendor.editorial_score,
      last_reviewed: dateOnly(vendor.last_reviewed),
      reviewer_notes: vendor.reviewer_notes ?? "Vendor transparency review is available.",
    })),
    articles: dedupeArticlesBySlug([...draftArticles, ...generatedClaimArticles]),
  };

  return publicContentBundleSchema.parse(bundle);
};
