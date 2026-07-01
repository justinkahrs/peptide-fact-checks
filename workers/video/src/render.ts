import {spawn} from "node:child_process";
import {mkdir, writeFile} from "node:fs/promises";
import {join, resolve} from "node:path";
import {buildSocialVideoCopy, type EvidenceItem, type ExtractedClaim, type GradeResult} from "@peptidecheck/core";
import pg from "pg";
import {z} from "zod";
import {FactCheckVideoSchema} from "./fact-check-video";

export type RenderRequest = {
  contentId?: string | undefined;
  props?: z.infer<typeof FactCheckVideoSchema> | undefined;
};

const outputDir = process.env.RENDER_OUTPUT_DIR ?? resolve(process.cwd(), "renders");
const publicBaseUrl = process.env.RENDER_PUBLIC_BASE_URL ?? "http://localhost:4100/renders";

const databaseUrl = process.env.DATABASE_URL;

const siteUrl = () => (process.env.PUBLIC_SITE_URL ?? "https://peptidefactchecks.com").replace(/\/+$/, "");

const fetchPropsForContent = async (contentId: string): Promise<z.infer<typeof FactCheckVideoSchema>> => {
  if (!databaseUrl) throw new Error("DATABASE_URL is required for contentId renders.");

  const client = new pg.Client({connectionString: databaseUrl});
  await client.connect();
  try {
    const result = await client.query<{
      peptide_name: string;
      claim_text: string;
      evidence_grade: string;
      verdict: string;
      confidence_score: number;
      claim_type: ExtractedClaim["claimType"];
      outcome: string | null;
      population: string | null;
      peptide_slug: string;
      claim_slug: string;
      reviewer_notes: string;
      risk_level: GradeResult["riskLevel"];
      regulatory_risk: GradeResult["regulatoryRisk"];
      risk_flags: string[] | null;
    }>(
      `
        SELECT
          p.name AS peptide_name,
          p.slug AS peptide_slug,
          c.claim_text,
          c.evidence_grade,
          c.verdict,
          c.confidence_score,
          c.claim_type,
          c.outcome,
          c.population,
          c.slug AS claim_slug,
          c.reviewer_notes,
          c.risk_level,
          c.regulatory_risk,
          c.risk_flags
        FROM content_drafts cd
        JOIN claims c ON c.id = cd.claim_id
        JOIN peptides p ON p.id = c.peptide_id
        WHERE cd.id = $1
      `,
      [contentId],
    );

    const row = result.rows[0];
    if (!row) throw new Error(`Content draft not found: ${contentId}`);
    if (!row.evidence_grade || !row.verdict) throw new Error(`Claim for content draft ${contentId} has not been graded.`);

    const evidenceResult = await client.query<{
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
        SELECT
          ei.title,
          ei.url,
          ei.source_type,
          ei.publication_date,
          ei.evidence_summary,
          ei.relevance_score,
          ei.quality_score,
          ei.human_study,
          ei.animal_study,
          ei.in_vitro,
          ei.regulatory_document
        FROM evidence_items ei
        JOIN claim_evidence ce ON ce.evidence_item_id = ei.id
        WHERE ce.claim_id = (
          SELECT claim_id
          FROM content_drafts
          WHERE id = $1
        )
        ORDER BY
          CASE WHEN ce.reviewer_status = 'approved' THEN 0 ELSE 1 END,
          ce.relevance_score DESC,
          ei.quality_score DESC
      `,
      [contentId],
    );

    const evidence: EvidenceItem[] = evidenceResult.rows.map((item) => ({
      title: item.title,
      url: item.url,
      sourceType: item.source_type,
      ...(item.publication_date ? {publicationDate: item.publication_date} : {}),
      evidenceSummary: item.evidence_summary,
      relevanceScore: item.relevance_score,
      qualityScore: item.quality_score,
      humanStudy: item.human_study,
      animalStudy: item.animal_study,
      inVitro: item.in_vitro,
      regulatoryDocument: item.regulatory_document,
    }));

    const claim: ExtractedClaim = {
      peptideName: row.peptide_name,
      peptideSlug: row.peptide_slug,
      claimText: row.claim_text,
      claimType: row.claim_type,
      outcome: row.outcome ?? "the claimed outcome",
      population: row.population ?? "humans",
      riskLevel: row.risk_level,
      riskFlags: row.risk_flags ?? [],
      confidenceScore: row.confidence_score ?? 0,
      sourceType: "database",
    };

    const grade: GradeResult = {
      evidenceGrade: row.evidence_grade as GradeResult["evidenceGrade"],
      verdict: row.verdict as GradeResult["verdict"],
      confidenceScore: row.confidence_score ?? 0,
      explanation: row.reviewer_notes ?? "This claim needs cautious interpretation.",
      riskLevel: row.risk_level,
      regulatoryRisk: row.regulatory_risk,
    };

    const copy = buildSocialVideoCopy(claim, grade, evidence);

    return {
      brandName: "Peptide Fact Checks",
      peptideName: row.peptide_name,
      claim: row.claim_text,
      verdict: copy.verdictLabel,
      grade: row.evidence_grade,
      caveat: copy.caveatLine,
      source: copy.sourceLabel,
      cta: copy.cta,
      hook: copy.hook,
      claimQuestion: copy.claimQuestion,
      verdictLabel: copy.verdictLabel,
      verdictSummary: copy.verdictSummary,
      verdictDetail: copy.verdictDetail,
      evidenceTakeaway: copy.evidenceTakeaway,
      gradeLine: copy.gradeLine,
      sourceLabel: copy.sourceLabel,
      sourceDetail: copy.sourceDetail,
      sourcePreview: copy.sourcePreview,
      safetyLine: copy.safetyLine,
      finalTakeaway: copy.finalTakeaway,
      claimUrl: `${siteUrl()}/claims/${row.claim_slug}`,
    };
  } finally {
    await client.end();
  }
};

const run = (command: string, args: string[]) =>
  new Promise<void>((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: resolve(new URL("..", import.meta.url).pathname),
      stdio: "pipe",
      env: process.env,
    });

    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(stderr || `${command} exited with ${code}`));
    });
  });

export const renderFactCheckVideo = async (request: RenderRequest) => {
  await mkdir(outputDir, {recursive: true});
  const props = FactCheckVideoSchema.parse(
    request.props ?? (request.contentId ? await fetchPropsForContent(request.contentId) : undefined),
  );

  const id = request.contentId ?? `manual-${Date.now()}`;
  const safeId = id.replace(/[^a-zA-Z0-9-]/g, "-");
  const propsPath = join(outputDir, `${safeId}.props.json`);
  const outputPath = join(outputDir, `${safeId}.mp4`);

  await writeFile(propsPath, JSON.stringify(props, null, 2));

  if (process.env.RENDER_DRY_RUN === "true") {
    await writeFile(`${outputPath}.json`, JSON.stringify({dryRun: true, props}, null, 2));
    return {
      outputPath: `${outputPath}.json`,
      publicUrl: `${publicBaseUrl}/${safeId}.mp4.json`,
      props,
      dryRun: true,
    };
  }

  await run("npx", [
    "remotion",
    "render",
    "src/index.ts",
    "FactCheckVideo",
    outputPath,
    `--props=${propsPath}`,
    "--overwrite",
    "--codec=h264",
  ]);

  return {
    outputPath,
    publicUrl: `${publicBaseUrl}/${safeId}.mp4`,
    props,
    dryRun: false,
  };
};
