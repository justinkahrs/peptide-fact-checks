import crypto from "node:crypto";
import {
  MVP_PEPTIDES,
  discoverPeptideResearchSources,
  extractClaims,
  generateContent,
  gradeEvidence,
  retrieveEvidenceForClaim,
  retrieveEvidence,
  type EvidenceItem,
  type ExtractedClaim,
  type GradeResult,
  type PeptideEntity,
  type SourceInput,
} from "@peptidecheck/core";
import {query} from "./db";

const sha256 = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

const credibilityForSource = (source: SourceInput) => {
  const explicit = source.metadata?.["credibilityCategory"];
  if (typeof explicit === "string") {
    return explicit;
  }
  if (source.sourceType === "clinical_trial_registry") {
    return "clinical_registry";
  }
  if (source.platform === "pubmed") {
    return "peer_reviewed";
  }
  if (source.platform === "manual") {
    return "unknown";
  }
  return "social_anecdote";
};

type ClaimRow = {
  id: string;
  slug: string;
  claim_text: string;
  claim_type: ExtractedClaim["claimType"];
  outcome: string;
  population: string;
  risk_level: ExtractedClaim["riskLevel"];
  risk_flags: string[];
  peptide_name: string;
  peptide_slug: string;
  publication_status: string;
};

type PeptideCatalogItem = PeptideEntity & {
  status?: string;
};

type AutomationGateResult = {
  claimId: string;
  slug: string;
  status: "published" | "ready_for_approval" | "needs_manual_review" | "not_publishable";
  reason: string;
};

type ResearchAutopilotOptions = {
  maxPerPeptide?: number;
  includeEmergingPeptides?: boolean;
  maxEmergingSources?: number;
  maxClaimsToCheck?: number;
  generateDrafts?: boolean;
  autoPublishSafeClaims?: boolean;
  requestStaticExport?: boolean;
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 96);

const metadataCandidatePeptides = (source: SourceInput): PeptideCatalogItem[] => {
  const candidates = source.metadata?.["candidatePeptides"];
  if (!Array.isArray(candidates)) return [];

  return candidates.flatMap((candidate) => {
    if (!candidate || typeof candidate !== "object") return [];
    const record = candidate as Record<string, unknown>;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    const slug =
      typeof record.slug === "string" && record.slug.trim()
        ? record.slug.trim()
        : name
          ? slugify(name)
          : "";
    if (!name || !slug) return [];

    return [
      {
        name,
        slug,
        aliases: Array.isArray(record.aliases)
          ? record.aliases.filter((alias): alias is string => typeof alias === "string")
          : [],
        category: typeof record.category === "string" ? record.category : "auto-discovered peptide candidate",
        commonClaimedUses: Array.isArray(record.commonClaimedUses)
          ? record.commonClaimedUses.filter((claim): claim is string => typeof claim === "string")
          : ["general peptide claim review"],
        status: "draft",
      },
    ];
  });
};

const loadPeptideCatalog = async (source: SourceInput): Promise<PeptideCatalogItem[]> => {
  const result = await query<{
    name: string;
    slug: string;
    aliases: string[] | null;
    category: string | null;
    common_claims: string[] | null;
    status: string;
  }>(
    `
      SELECT name, slug, aliases, category, common_claims, status
      FROM peptides
      WHERE status <> 'archived'
      ORDER BY updated_at DESC
      LIMIT 1000
    `,
  );

  const bySlug = new Map<string, PeptideCatalogItem>();
  const add = (peptide: PeptideCatalogItem) => {
    if (!peptide.slug || bySlug.has(peptide.slug)) return;
    bySlug.set(peptide.slug, peptide);
  };

  for (const peptide of MVP_PEPTIDES) {
    add({...peptide, status: "approved"});
  }
  for (const row of result.rows) {
    add({
      name: row.name,
      slug: row.slug,
      aliases: row.aliases ?? [],
      category: row.category ?? "research peptide",
      commonClaimedUses: row.common_claims ?? [],
      status: row.status,
    });
  }
  for (const peptide of metadataCandidatePeptides(source)) {
    add(peptide);
  }

  return [...bySlug.values()];
};

export const ingestSourceAndExtractClaims = async (source: SourceInput) => {
  const contentHash = sha256(`${source.url ?? ""}\n${source.title}\n${source.body}`);
  const sourceParams = [
    source.sourceType,
    source.platform,
    source.title,
    source.url ?? null,
    source.author ?? null,
    source.body,
    source.publishedAt ?? null,
    contentHash,
    Number(source.metadata?.["viralityScore"] ?? 10),
    credibilityForSource(source),
    JSON.stringify(source.metadata ?? {}),
  ];

  const insertedSource = await query<{id: string}>(
    `
      INSERT INTO sources (
        source_type, platform, title, url, canonical_url, author, body,
        published_at, content_hash, virality_score, credibility_category, status, metadata
      )
      VALUES ($1, $2, $3, $4, $4, $5, $6, $7, $8, $9, $10, 'useful', $11)
      ON CONFLICT DO NOTHING
      RETURNING id
    `,
    sourceParams,
  );

  let sourceId = insertedSource.rows[0]?.id;
  if (!sourceId) {
    const existingSource = await query<{id: string}>(
      `
        SELECT id
        FROM sources
        WHERE (($1::text IS NOT NULL AND canonical_url = $1) OR content_hash = $2)
        ORDER BY updated_at DESC
        LIMIT 1
      `,
      [source.url ?? null, contentHash],
    );
    sourceId = existingSource.rows[0]?.id;
  }

  if (!sourceId) throw new Error("Unable to insert or locate source after dedupe.");

  await query(
    `
      UPDATE sources
      SET title = $2, body = $3, status = 'useful', metadata = $4, updated_at = now()
      WHERE id = $1
    `,
    [sourceId, source.title, source.body, JSON.stringify(source.metadata ?? {})],
  );

  const peptideCatalog = await loadPeptideCatalog(source);
  const extractedClaims = extractClaims(source, peptideCatalog);
  const claimRows: ClaimRow[] = [];

  for (const claim of extractedClaims) {
    const peptide = peptideCatalog.find((item) => item.slug === claim.peptideSlug);
    const peptideStatus = peptide?.status === "approved" || peptide?.status === "published" ? peptide.status : "draft";
    const peptideResult = await query<{id: string; name: string; slug: string}>(
      `
        INSERT INTO peptides (name, aliases, category, common_claims, slug, status)
        VALUES ($1, $2, $3, $4, $5, $6::publication_status)
        ON CONFLICT (slug) DO UPDATE SET
          common_claims = (
            SELECT ARRAY(
              SELECT DISTINCT merged_claim.value
              FROM unnest(peptides.common_claims || EXCLUDED.common_claims) AS merged_claim(value)
              WHERE length(merged_claim.value) > 0
            )
          ),
          updated_at = now()
        RETURNING id, name, slug
      `,
      [
        peptide?.name ?? claim.peptideName,
        peptide?.aliases ?? [],
        peptide?.category ?? "research peptide",
        peptide?.commonClaimedUses ?? [claim.outcome],
        claim.peptideSlug,
        peptideStatus,
      ],
    );

    const peptideRow = peptideResult.rows[0]!;
    const claimSlug = slugify(`${claim.peptideSlug}-${claim.outcome}`);

    const result = await query<ClaimRow>(
      `
        INSERT INTO claims (
          peptide_id, primary_source_id, claim_text, slug, claim_type, outcome, population,
          confidence_score, risk_level, regulatory_risk, risk_flags, status, publication_status
        )
        VALUES (
          $1, $2, $3, $4, $5::claim_type, $6, $7, $8, $9::risk_level,
          CASE
            WHEN $9::risk_level IN ('high'::risk_level, 'critical'::risk_level)
              THEN 'high'::risk_level
            ELSE 'medium'::risk_level
          END,
          $10, $11::review_status, 'draft'::publication_status
        )
        ON CONFLICT (slug) DO UPDATE SET
          primary_source_id = CASE
            WHEN claims.publication_status = 'published' THEN claims.primary_source_id
            ELSE EXCLUDED.primary_source_id
          END,
          confidence_score = CASE
            WHEN claims.publication_status = 'published' THEN claims.confidence_score
            ELSE EXCLUDED.confidence_score
          END,
          risk_level = CASE
            WHEN claims.publication_status = 'published' THEN claims.risk_level
            ELSE EXCLUDED.risk_level
          END,
          risk_flags = CASE
            WHEN claims.publication_status = 'published' THEN claims.risk_flags
            ELSE EXCLUDED.risk_flags
          END,
          status = CASE
            WHEN claims.publication_status = 'published' THEN claims.status
            ELSE EXCLUDED.status
          END,
          updated_at = now()
        RETURNING
          id,
          slug,
          claim_text,
          claim_type,
          outcome,
          population,
          risk_level,
          risk_flags,
          $12::text AS peptide_name,
          $13::text AS peptide_slug,
          publication_status
      `,
      [
        peptideRow.id,
        sourceId,
        claim.claimText,
        claimSlug,
        claim.claimType,
        claim.outcome,
        claim.population,
        claim.confidenceScore,
        claim.riskLevel,
        claim.riskFlags,
        claim.riskLevel === "high" || claim.riskLevel === "critical"
          ? "medical_claim_risk"
          : "needs_source_check",
        peptideRow.name,
        peptideRow.slug,
      ],
    );

    const claimRow = result.rows[0]!;
    await query(
      "INSERT INTO claim_sources (claim_id, source_id, relationship) VALUES ($1, $2, 'workflow_source') ON CONFLICT DO NOTHING",
      [claimRow.id, sourceId],
    );
    claimRows.push(claimRow);
  }

  return {sourceId, claims: claimRows};
};

export const discoverSourcesAndExtractClaims = async (options?: {
  maxPerPeptide?: number;
  includeEmergingPeptides?: boolean;
  maxEmergingSources?: number;
}) => {
  const sources = await discoverPeptideResearchSources({
    maxPerPeptide: options?.maxPerPeptide ?? 5,
    includeEmergingPeptides: options?.includeEmergingPeptides ?? false,
    maxEmergingSources: options?.maxEmergingSources ?? 25,
  });

  const results = [];
  let claimsProcessed = 0;

  for (const source of sources) {
    const result = await ingestSourceAndExtractClaims(source);
    results.push({
      sourceId: result.sourceId,
      sourceTitle: source.title,
      sourceUrl: source.url,
      claims: result.claims,
    });
    claimsProcessed += result.claims.length;
  }

  return {
    sourcesDiscovered: sources.length,
    claimsProcessed,
    results,
  };
};

const getClaim = async (claimId: string): Promise<ClaimRow> => {
  const result = await query<ClaimRow>(
    `
      SELECT
        c.id,
        c.slug,
        c.claim_text,
        c.claim_type,
        c.outcome,
        c.population,
        c.risk_level,
        c.risk_flags,
        c.publication_status,
        p.name AS peptide_name,
        p.slug AS peptide_slug
      FROM claims c
      JOIN peptides p ON p.id = c.peptide_id
      WHERE c.id = $1
    `,
    [claimId],
  );

  if (!result.rows[0]) throw new Error(`Claim not found: ${claimId}`);
  return result.rows[0];
};

const toExtractedClaim = (row: ClaimRow): ExtractedClaim => ({
  peptideName: row.peptide_name,
  peptideSlug: row.peptide_slug,
  claimText: row.claim_text,
  claimType: row.claim_type,
  outcome: row.outcome,
  population: row.population,
  riskLevel: row.risk_level,
  riskFlags: row.risk_flags ?? [],
  confidenceScore: 70,
  sourceType: "workflow",
});

export const runEvidenceCheck = async (claimId: string) => {
  const row = await getClaim(claimId);
  const claim = toExtractedClaim(row);
  let evidence: EvidenceItem[];
  try {
    evidence = await retrieveEvidenceForClaim(claim);
    if (evidence.length === 0) {
      evidence = retrieveEvidence(claim);
    }
  } catch (error) {
    console.warn("Live evidence retrieval failed; falling back to deterministic evidence.", error);
    evidence = retrieveEvidence(claim);
  }
  const grade = gradeEvidence(claim, evidence);

  for (const item of evidence) {
    const evidenceResult = await query<{id: string}>(
      `
        INSERT INTO evidence_items (
          title, authors, source_type, publication_date, url, abstract, evidence_summary,
          relevance_score, quality_score, human_study, animal_study, in_vitro, regulatory_document
        )
        VALUES ($1, $2, $3, $4, $5, NULL, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (url) DO UPDATE SET
          evidence_summary = EXCLUDED.evidence_summary,
          relevance_score = EXCLUDED.relevance_score,
          quality_score = EXCLUDED.quality_score,
          updated_at = now()
        RETURNING id
      `,
      [
        item.title,
        [],
        item.sourceType,
        item.publicationDate ?? null,
        item.url,
        item.evidenceSummary,
        item.relevanceScore,
        item.qualityScore,
        item.humanStudy,
        item.animalStudy,
        item.inVitro,
        item.regulatoryDocument,
      ],
    );

    await query(
      `
        INSERT INTO claim_evidence (claim_id, evidence_item_id, relevance_score, reviewer_status)
        VALUES ($1, $2, $3, 'pending')
        ON CONFLICT (claim_id, evidence_item_id) DO UPDATE SET relevance_score = EXCLUDED.relevance_score
      `,
      [claimId, evidenceResult.rows[0]!.id, item.relevanceScore],
    );
  }

  await query(
    `
      UPDATE claims
      SET
        evidence_grade = $2,
        verdict = $3,
        confidence_score = $4,
        risk_level = $5,
        regulatory_risk = $6,
        reviewer_notes = $7,
        status = 'evidence_retrieved'
      WHERE id = $1
    `,
    [
      claimId,
      grade.evidenceGrade,
      grade.verdict,
      grade.confidenceScore,
      grade.riskLevel,
      grade.regulatoryRisk,
      grade.explanation,
    ],
  );

  await query(
    `
      INSERT INTO grade_history (claim_id, new_grade, new_verdict, reason, changed_by)
      VALUES ($1, $2, $3, $4, 'workflow')
    `,
    [claimId, grade.evidenceGrade, grade.verdict, grade.explanation],
  );

  return {claimId, evidence, grade};
};

const getEvidenceForClaim = async (claimId: string): Promise<EvidenceItem[]> => {
  const result = await query<{
    title: string;
    url: string;
    source_type: EvidenceItem["sourceType"];
    publication_date: string | null;
    evidence_summary: string;
    relevance_score: number;
    quality_score: number;
    human_study: boolean;
    animal_study: boolean;
    in_vitro: boolean;
    regulatory_document: boolean;
  }>(
    `
      SELECT ei.*
      FROM evidence_items ei
      JOIN claim_evidence ce ON ce.evidence_item_id = ei.id
      WHERE ce.claim_id = $1
      ORDER BY ce.relevance_score DESC
    `,
    [claimId],
  );

  return result.rows.map((item) => ({
    title: item.title,
    url: item.url,
    sourceType: item.source_type,
    publicationDate: item.publication_date ?? undefined,
    evidenceSummary: item.evidence_summary,
    relevanceScore: item.relevance_score,
    qualityScore: item.quality_score,
    humanStudy: item.human_study,
    animalStudy: item.animal_study,
    inVitro: item.in_vitro,
    regulatoryDocument: item.regulatory_document,
  }));
};

const getGradeForClaim = async (claimId: string): Promise<GradeResult> => {
  const result = await query<{
    evidence_grade: GradeResult["evidenceGrade"];
    verdict: GradeResult["verdict"];
    confidence_score: number;
    reviewer_notes: string;
    risk_level: GradeResult["riskLevel"];
    regulatory_risk: GradeResult["regulatoryRisk"];
  }>(
    "SELECT evidence_grade, verdict, confidence_score, reviewer_notes, risk_level, regulatory_risk FROM claims WHERE id = $1",
    [claimId],
  );
  const row = result.rows[0];
  if (!row?.evidence_grade || !row.verdict) throw new Error("Claim has not been graded.");

  return {
    evidenceGrade: row.evidence_grade,
    verdict: row.verdict,
    confidenceScore: row.confidence_score,
    explanation: row.reviewer_notes,
    riskLevel: row.risk_level,
    regulatoryRisk: row.regulatory_risk,
  };
};

export const generateContentDrafts = async (claimId: string) => {
  const row = await getClaim(claimId);
  const claim = toExtractedClaim(row);
  const evidence = await getEvidenceForClaim(claimId);
  const grade = await getGradeForClaim(claimId);
  const content = generateContent(claim, grade, evidence);

  const drafts = [
    {
      platform: "website",
      contentType: "claim_page",
      title: content.articleTitle,
      articleBody: content.articleBody,
      status: "needs_review",
    },
    {
      platform: "instagram",
      contentType: "reel_script",
      title: `${claim.peptideName} evidence card`,
      script: content.reelScript,
      caption: content.instagramCaption,
      status: "approved",
    },
    {
      platform: "tiktok",
      contentType: "reel_script",
      title: `${claim.peptideName} TikTok evidence card`,
      script: content.reelScript,
      caption: content.tiktokCaption,
      status: "approved",
    },
    {
      platform: "newsletter",
      contentType: "newsletter_brief",
      title: `${claim.peptideName} evidence brief`,
      caption: content.newsletterBrief,
      status: "needs_review",
    },
  ] as const;

  const ids: string[] = [];
  for (const draft of drafts) {
    const existing = await query<{id: string}>(
      `
        SELECT id
        FROM content_drafts
        WHERE claim_id = $1 AND platform = $2 AND content_type = $3
        ORDER BY created_at DESC
        LIMIT 1
      `,
      [claimId, draft.platform, draft.contentType],
    );

    const result = existing.rows[0]?.id
      ? await query<{id: string}>(
          `
            UPDATE content_drafts
            SET
              title = $2,
              script = $3,
              caption = $4,
              article_body = $5,
              disclosure_required = $6,
              disclosure_text = $7,
              status = CASE
                WHEN status IN ('published', 'scheduled', 'rendered', 'rendering') THEN status
                ELSE $8::content_status
              END,
              metadata = metadata || '{"workflow": true}'::jsonb,
              updated_at = now()
            WHERE id = $1
            RETURNING id
          `,
          [
            existing.rows[0].id,
            draft.title,
            "script" in draft ? draft.script : null,
            "caption" in draft ? draft.caption : null,
            "articleBody" in draft ? draft.articleBody : null,
            content.disclosureRequired,
            content.disclosureText ?? null,
            draft.status,
          ],
        )
      : await query<{id: string}>(
          `
            INSERT INTO content_drafts (
              claim_id, platform, content_type, title, script, caption, article_body,
              disclosure_required, disclosure_text, status, metadata
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, '{"workflow": true}'::jsonb)
            RETURNING id
          `,
          [
            claimId,
            draft.platform,
            draft.contentType,
            draft.title,
            "script" in draft ? draft.script : null,
            "caption" in draft ? draft.caption : null,
            "articleBody" in draft ? draft.articleBody : null,
            content.disclosureRequired,
            content.disclosureText ?? null,
            draft.status,
          ],
        );
    ids.push(result.rows[0]!.id);
  }

  await query("UPDATE claims SET status = 'draft_generated' WHERE id = $1", [claimId]);
  return {claimId, draftIds: ids, content};
};

const publishableVerdicts = new Set(["supported", "promising_but_unproven", "limited_evidence"]);
const publishableGrades = new Set(["A", "B", "C"]);
const manualReviewRiskFlags = new Set([
  "dosing_or_route_claim",
  "disease_treatment_claim",
  "regulatory_claim",
  "unsafe_certainty_language",
]);

const applyAutomationReviewGate = async (
  claimId: string,
  autoPublishSafeClaims: boolean,
): Promise<AutomationGateResult> => {
  const result = await query<{
    id: string;
    slug: string;
    peptide_id: string;
    evidence_grade: string | null;
    verdict: string | null;
    risk_level: string;
    regulatory_risk: string;
    risk_flags: string[] | null;
    evidence_count: number | string;
    usable_evidence_count: number | string;
  }>(
    `
      SELECT
        c.id,
        c.slug,
        c.peptide_id,
        c.evidence_grade,
        c.verdict,
        c.risk_level,
        c.regulatory_risk,
        c.risk_flags,
        count(ce.evidence_item_id) AS evidence_count,
        count(ce.evidence_item_id) FILTER (WHERE ei.source_type <> 'search_log') AS usable_evidence_count
      FROM claims c
      LEFT JOIN claim_evidence ce ON ce.claim_id = c.id
      LEFT JOIN evidence_items ei ON ei.id = ce.evidence_item_id
      WHERE c.id = $1
      GROUP BY c.id
    `,
    [claimId],
  );

  const claim = result.rows[0];
  if (!claim) throw new Error(`Claim not found for automation gate: ${claimId}`);

  const riskFlags = claim.risk_flags ?? [];
  const safeRisk =
    ["low", "medium"].includes(claim.risk_level) &&
    ["low", "medium"].includes(claim.regulatory_risk) &&
    !riskFlags.some((flag) => manualReviewRiskFlags.has(flag));
  const hasUsableEvidence = Number(claim.usable_evidence_count) > 0;
  const hasPublishableGrade = claim.evidence_grade ? publishableGrades.has(claim.evidence_grade) : false;
  const hasPublishableVerdict = claim.verdict ? publishableVerdicts.has(claim.verdict) : false;

  if (!hasUsableEvidence) {
    await query(
      "UPDATE claims SET status = 'needs_source_check', publication_status = 'review' WHERE id = $1",
      [claimId],
    );
    return {
      claimId,
      slug: claim.slug,
      status: "not_publishable",
      reason: "No usable non-placeholder evidence was retrieved.",
    };
  }

  if (!safeRisk || !hasPublishableGrade || !hasPublishableVerdict) {
    await query(
      `
        UPDATE claims
        SET
          status = CASE
            WHEN risk_level IN ('high', 'critical') THEN 'medical_claim_risk'::review_status
            WHEN regulatory_risk = 'high' THEN 'legal_regulatory_risk'::review_status
            ELSE 'ready_for_approval'::review_status
          END,
          publication_status = 'review'
        WHERE id = $1
      `,
      [claimId],
    );
    return {
      claimId,
      slug: claim.slug,
      status: !safeRisk ? "needs_manual_review" : "not_publishable",
      reason: !safeRisk
        ? "Risk flags or high regulatory risk require human approval."
        : "Grade or verdict is not eligible for automatic publication.",
    };
  }

  if (!autoPublishSafeClaims) {
    await query(
      "UPDATE claims SET status = 'ready_for_approval', publication_status = 'review' WHERE id = $1",
      [claimId],
    );
    return {
      claimId,
      slug: claim.slug,
      status: "ready_for_approval",
      reason: "Safe for reviewer approval; auto-publishing is disabled.",
    };
  }

  await query(
    `
      UPDATE claims
      SET
        status = 'published',
        publication_status = 'published',
        approved_by = 'research-autopilot',
        approved_at = COALESCE(approved_at, now()),
        published_at = COALESCE(published_at, now()),
        last_reviewed = CURRENT_DATE
      WHERE id = $1
    `,
    [claimId],
  );
  await query(
    `
      UPDATE claim_evidence
      SET reviewer_status = 'approved',
          reviewer_notes = COALESCE(reviewer_notes, 'Approved by safe-claim automation gate.')
      WHERE claim_id = $1
    `,
    [claimId],
  );
  await query(
    "UPDATE peptides SET status = 'approved', last_reviewed = CURRENT_DATE WHERE id = $1 AND status IN ('draft', 'review', 'approved')",
    [claim.peptide_id],
  );
  await query(
    `
      UPDATE content_drafts
      SET status = 'approved', updated_at = now()
      WHERE claim_id = $1 AND status IN ('draft', 'needs_review')
    `,
    [claimId],
  );

  return {
    claimId,
    slug: claim.slug,
    status: "published",
    reason: "Low/medium-risk claim had usable evidence, an eligible grade, and auto-publishing was enabled.",
  };
};

export const runResearchAutopilot = async ({
  maxPerPeptide = 5,
  includeEmergingPeptides = true,
  maxEmergingSources = 25,
  maxClaimsToCheck = 25,
  generateDrafts = true,
  autoPublishSafeClaims = false,
  requestStaticExport = true,
}: ResearchAutopilotOptions = {}) => {
  const discovery = await discoverSourcesAndExtractClaims({
    maxPerPeptide,
    includeEmergingPeptides,
    maxEmergingSources,
  });

  const claimIds = [
    ...new Set(
      discovery.results.flatMap((item) =>
        item.claims
          .filter((claim) => claim.publication_status !== "published")
          .map((claim) => claim.id),
      ),
    ),
  ].slice(0, maxClaimsToCheck);

  const checkedClaims: Array<{
    claimId: string;
    evidenceCount: number;
    grade: GradeResult;
    gate: AutomationGateResult;
  }> = [];
  const errors: Array<{claimId: string; error: string}> = [];

  for (const claimId of claimIds) {
    try {
      const checked = await runEvidenceCheck(claimId);
      if (generateDrafts) {
        await generateContentDrafts(claimId);
      }
      const gate = await applyAutomationReviewGate(claimId, autoPublishSafeClaims);
      checkedClaims.push({
        claimId,
        evidenceCount: checked.evidence.length,
        grade: checked.grade,
        gate,
      });
    } catch (error) {
      errors.push({claimId, error: error instanceof Error ? error.message : String(error)});
    }
  }

  const publishedClaims = checkedClaims.filter((claim) => claim.gate.status === "published");
  const readyForApproval = checkedClaims.filter((claim) => claim.gate.status === "ready_for_approval");
  const needsManualReview = checkedClaims.filter((claim) => claim.gate.status === "needs_manual_review");

  return {
    discovery,
    claimsQueued: claimIds.length,
    claimsChecked: checkedClaims.length,
    contentDraftsGenerated: generateDrafts ? checkedClaims.length : 0,
    publishedClaims: publishedClaims.length,
    readyForApproval: readyForApproval.length,
    needsManualReview: needsManualReview.length,
    notPublishable: checkedClaims.filter((claim) => claim.gate.status === "not_publishable").length,
    staticExportRecommended: requestStaticExport && publishedClaims.length > 0,
    checkedClaims,
    errors,
  };
};

export const logWorkflowRun = async (
  workflowName: string,
  status: "success" | "partial_failure" | "failed" | "skipped",
  metadata: Record<string, unknown>,
) => {
  await query(
    `
      INSERT INTO workflow_runs (workflow_name, status, records_processed, completed_at, error_message, metadata)
      VALUES ($1, $2, $3, now(), $4, $5)
    `,
    [
      workflowName,
      status,
      Number(metadata["recordsProcessed"] ?? 0),
      typeof metadata["error"] === "string" ? metadata["error"] : null,
      JSON.stringify(metadata),
    ],
  );
};
