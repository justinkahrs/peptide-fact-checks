import crypto from "node:crypto";
import {
  MVP_PEPTIDES,
  extractClaims,
  generateContent,
  gradeEvidence,
  retrieveEvidence,
  type EvidenceItem,
  type ExtractedClaim,
  type GradeResult,
  type SourceInput,
} from "@peptidecheck/core";
import {query} from "./db";

const sha256 = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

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
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 96);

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
    source.platform === "manual" ? "unknown" : "social_anecdote",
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

  const extractedClaims = extractClaims(source);
  const claimRows: ClaimRow[] = [];

  for (const claim of extractedClaims) {
    const peptide = MVP_PEPTIDES.find((item) => item.slug === claim.peptideSlug);
    const peptideResult = await query<{id: string; name: string; slug: string}>(
      `
        INSERT INTO peptides (name, aliases, category, common_claims, slug, status)
        VALUES ($1, $2, $3, $4, $5, 'approved')
        ON CONFLICT (slug) DO UPDATE SET updated_at = now()
        RETURNING id, name, slug
      `,
      [
        peptide?.name ?? claim.peptideName,
        peptide?.aliases ?? [],
        peptide?.category ?? "research peptide",
        peptide?.commonClaimedUses ?? [claim.outcome],
        claim.peptideSlug,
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
          primary_source_id = EXCLUDED.primary_source_id,
          confidence_score = EXCLUDED.confidence_score,
          risk_level = EXCLUDED.risk_level,
          risk_flags = EXCLUDED.risk_flags,
          status = EXCLUDED.status,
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
          $13::text AS peptide_slug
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
  const evidence = retrieveEvidence(claim);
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
    const result = await query<{id: string}>(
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
