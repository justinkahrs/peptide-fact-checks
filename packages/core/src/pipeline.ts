import {DEFAULT_DISCLOSURE, MVP_PEPTIDES} from "./constants";
import {detectRiskFlags, riskLevelForFlags} from "./compliance";
import type {
  EvidenceItem,
  ExtractedClaim,
  GeneratedContent,
  GradeResult,
  PeptideEntity,
  SourceInput,
} from "./types";

export const detectPeptides = (
  source: Pick<SourceInput, "title" | "body">,
  peptides: PeptideEntity[] = MVP_PEPTIDES,
) => {
  const haystack = `${source.title}\n${source.body}`.toLowerCase();
  return peptides.filter((peptide) => {
    const aliases = [peptide.name, ...peptide.aliases].map((value) => value.toLowerCase());
    return aliases.some((alias) => haystack.includes(alias));
  });
};

const inferOutcome = (text: string) => {
  const lower = text.toLowerCase();
  if (/tendon|shoulder|injury|recovery|heal/.test(lower)) return "injury recovery";
  if (/fat|lipodystrophy|visceral|abdominal/.test(lower)) return "abdominal fat reduction in HIV-associated lipodystrophy";
  if (/skin|wrinkle|hair/.test(lower)) return "skin or hair appearance";
  if (/focus|cognition|memory|brain/.test(lower)) return "cognition";
  if (/sleep|aging|longevity/.test(lower)) return "aging or sleep";
  return "general wellness";
};

const inferClaimType = (text: string): ExtractedClaim["claimType"] => {
  const lower = text.toLowerCase();
  if (/legal|fda|approved|restricted|banned|compounded/.test(lower)) return "regulatory_status";
  if (/side effect|safe|safety|risk/.test(lower)) return "safety";
  if (/dose|mg|mcg|inject|protocol|cycle/.test(lower)) return "dosage";
  if (/vendor|coa|testing|lab|purity/.test(lower)) return "vendor_quality";
  return "efficacy";
};

export const extractClaims = (
  source: SourceInput,
  peptides: PeptideEntity[] = MVP_PEPTIDES,
): ExtractedClaim[] => {
  const detected = detectPeptides(source, peptides);
  const sourceText = `${source.title}. ${source.body}`;

  return detected.map((peptide) => {
    const outcome = inferOutcome(sourceText);
    const claimType = inferClaimType(sourceText);
    const riskFlags = detectRiskFlags(sourceText);

    const claimText =
      peptide.slug === "tesamorelin" && /lipodystrophy|visceral|abdominal fat/i.test(sourceText)
        ? "Tesamorelin reduces excess abdominal fat in adults with HIV-associated lipodystrophy."
        : `${peptide.name} is claimed to help with ${outcome} in humans.`;

    return {
      peptideName: peptide.name,
      peptideSlug: peptide.slug,
      claimText,
      claimType,
      outcome,
      population: "humans",
      riskLevel: riskLevelForFlags(riskFlags),
      riskFlags,
      confidenceScore: detected.length === 1 ? 82 : 68,
      sourceType: source.sourceType,
    };
  });
};

export const retrieveEvidence = (claim: ExtractedClaim): EvidenceItem[] => {
  if (claim.peptideSlug === "tesamorelin") {
    return [
      {
        title: "EGRIFTA WR prescribing information",
        url: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/022505s020lbl.pdf",
        sourceType: "regulatory_document",
        publicationDate: "2025-01-01",
        evidenceSummary:
          "FDA labeling states that EGRIFTA WR is indicated for reducing excess abdominal fat in HIV-infected adults with lipodystrophy and is not indicated for weight loss management.",
        relevanceScore: 98,
        qualityScore: 95,
        humanStudy: true,
        animalStudy: false,
        inVitro: false,
        regulatoryDocument: true,
      },
    ];
  }

  return [
    {
      title: "Dry-run evidence search placeholder",
      url: "https://pubmed.ncbi.nlm.nih.gov/",
      sourceType: "search_log",
      evidenceSummary:
        "Dry-run mode records that evidence retrieval is required. This placeholder is not sufficient for public publication.",
      relevanceScore: 35,
      qualityScore: 10,
      humanStudy: false,
      animalStudy: false,
      inVitro: false,
      regulatoryDocument: false,
    },
  ];
};

export const gradeEvidence = (claim: ExtractedClaim, evidence: EvidenceItem[]): GradeResult => {
  const hasRegulatoryApproval = evidence.some(
    (item) => item.regulatoryDocument && item.humanStudy && item.qualityScore >= 90,
  );
  const hasOnlyPlaceholder = evidence.every((item) => item.sourceType === "search_log");

  if (hasRegulatoryApproval) {
    return {
      evidenceGrade: "A",
      verdict: "supported",
      confidenceScore: 92,
      explanation:
        "The claim is supported within the narrow FDA-labeled context represented by the cited prescribing information. This does not support broader wellness, weight-loss, or off-label claims.",
      riskLevel: claim.riskLevel === "low" ? "medium" : claim.riskLevel,
      regulatoryRisk: "medium",
    };
  }

  if (hasOnlyPlaceholder) {
    return {
      evidenceGrade: "D",
      verdict: "unknown",
      confidenceScore: 38,
      explanation:
        "The dry-run pipeline did not attach sufficient approved evidence. A reviewer must add and verify sources before public publication.",
      riskLevel: claim.riskLevel,
      regulatoryRisk: claim.riskFlags.includes("regulatory_claim") ? "high" : "medium",
    };
  }

  return {
    evidenceGrade: "C",
    verdict: "limited_evidence",
    confidenceScore: 55,
    explanation:
      "Available evidence is limited or indirect. Public language should stay cautious until human clinical evidence is verified.",
    riskLevel: claim.riskLevel,
    regulatoryRisk: "medium",
  };
};

export const generateContent = (
  claim: ExtractedClaim,
  grade: GradeResult,
  evidence: EvidenceItem[],
): GeneratedContent => {
  const sourceLine = evidence
    .filter((item) => item.sourceType !== "search_log")
    .map((item) => `- ${item.title}: ${item.url}`)
    .join("\n");

  const articleTitle = `${claim.peptideName} for ${claim.outcome}: Evidence Check`;
  const verdictText = grade.verdict.replaceAll("_", " ");

  return {
    articleTitle,
    articleBody: `# ${articleTitle}

## Verdict
${verdictText}

## Evidence Grade
${grade.evidenceGrade}

## Claim
${claim.claimText}

## What the Evidence Shows
${grade.explanation}

## Risks and Unknowns
This page is educational and does not provide dosing, self-administration instructions, or personalized medical advice.

## Sources
${sourceLine || "- Evidence source review is required before publication."}
`,
    reelScript: `Everyone is asking whether ${claim.peptideName} really helps with ${claim.outcome}. The atomic claim is: ${claim.claimText} Evidence grade: ${grade.evidenceGrade}. Verdict: ${verdictText}. The important caveat: internet claims are not the same as verified clinical evidence. Full evidence card is on PeptideCheck.`,
    instagramCaption: `${claim.peptideName} claim check: ${verdictText}. Evidence grade: ${grade.evidenceGrade}. Read the full evidence card before treating online anecdotes like clinical evidence.\n\n${DEFAULT_DISCLOSURE}`,
    tiktokCaption: `${claim.peptideName} evidence check: ${verdictText}. Grade ${grade.evidenceGrade}. Full source card on PeptideCheck.`,
    newsletterBrief: `${claim.peptideName}: ${claim.claimText} Verdict: ${verdictText}. Grade: ${grade.evidenceGrade}.`,
    disclosureRequired: true,
    disclosureText: DEFAULT_DISCLOSURE,
  };
};

export const runDryRunPipeline = (source: SourceInput) => {
  const claims = extractClaims(source);
  const firstClaim = claims[0];

  if (!firstClaim) {
    return {
      source,
      claims: [],
      evidence: [],
      grade: null,
      content: null,
    };
  }

  const evidence = retrieveEvidence(firstClaim);
  const grade = gradeEvidence(firstClaim, evidence);
  const content = generateContent(firstClaim, grade, evidence);

  return {
    source,
    claims,
    evidence,
    grade,
    content,
  };
};

