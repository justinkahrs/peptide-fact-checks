import {DEFAULT_DISCLOSURE} from "./constants";
import type {EvidenceItem, ExtractedClaim, GradeResult, VerdictLabel} from "./types";

export type SocialVideoCopy = {
  hook: string;
  claimLine: string;
  claimQuestion: string;
  verdictLabel: string;
  verdictSummary: string;
  verdictDetail: string;
  evidenceTakeaway: string;
  gradeLine: string;
  caveatLine: string;
  sourceLabel: string;
  sourceDetail: string;
  sourcePreview: string;
  safetyLine: string;
  finalTakeaway: string;
  cta: string;
  reelScript: string;
  instagramCaption: string;
  tiktokCaption: string;
  newsletterBrief: string;
};

const verdictLabels: Record<VerdictLabel, string> = {
  supported: "Supported, with limits",
  promising_but_unproven: "Promising, not proven",
  limited_evidence: "Limited evidence",
  mostly_animal_evidence: "Mostly early-stage evidence",
  anecdotal_only: "Anecdotes are not proof",
  overhyped: "Overhyped",
  unsupported: "Not supported",
  misleading: "Misleading",
  risky: "Risky claim",
  regulatory_concern: "Regulatory concern",
  unknown: "Not enough evidence yet",
};

const gradeMeanings: Record<GradeResult["evidenceGrade"], string> = {
  A: "strong support for the exact claim, not every broader internet version of it",
  B: "credible human evidence, but the claim still needs boundaries",
  C: "some relevant evidence, but not enough to treat the claim as settled",
  D: "weak or indirect evidence for the exact claim",
  F: "the public claim overreaches or conflicts with the source trail",
  R: "review required before this should be repeated publicly",
};

const maxLength = (value: string, limit: number) => {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= limit) return normalized;
  const sliced = normalized.slice(0, limit - 1).replace(/\s+\S*$/, "");
  return `${sliced || normalized.slice(0, limit - 1)}...`;
};

const sentenceCase = (value: string) => {
  const clean = value.replaceAll("_", " ").replace(/\s+/g, " ").trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : clean;
};

const normalizeClaim = (claim: ExtractedClaim) =>
  maxLength(claim.claimText.replace(/\.$/, ""), 132);

const sourceKind = (item: EvidenceItem) => {
  if (item.regulatoryDocument) return "FDA or regulatory source";
  if (item.humanStudy) return "Human study";
  if (item.animalStudy) return "Animal study";
  if (item.inVitro) return "Lab study";
  if (item.sourceType === "review_article") return "Review article";
  if (item.sourceType === "warning_letter") return "Warning letter";
  if (item.sourceType === "vendor_claim") return "Vendor claim";
  return "Source trail";
};

const topSource = (evidence: EvidenceItem[]) =>
  evidence
    .filter((item) => item.sourceType !== "search_log")
    .sort((a, b) => b.qualityScore + b.relevanceScore - (a.qualityScore + a.relevanceScore))[0];

const strongestSourceLabel = (evidence: EvidenceItem[]) => {
  const source = topSource(evidence);
  if (!source) return "No reviewed source attached yet";
  return `${sourceKind(source)}: ${maxLength(source.title, 74)}`;
};

const strongestSourceDetail = (evidence: EvidenceItem[]) => {
  const source = topSource(evidence);
  if (!source) return "A reviewer still needs to attach and approve source material before this should go live.";
  return maxLength(source.evidenceSummary, 230);
};

const strongestSourcePreview = (evidence: EvidenceItem[]) => {
  const source = topSource(evidence);
  if (!source) {
    return "No reviewed source is attached yet, so this should stay in review instead of being treated as a public answer.";
  }
  const studyContext = source.regulatoryDocument
    ? "Regulatory labeling is strong evidence for the labeled use, but it is not a blank check for broader internet claims."
    : source.humanStudy
      ? "A human study matters, but the population, outcome, and product context still decide how far the claim can go."
      : source.animalStudy || source.inVitro
        ? "Early-stage evidence can explain a hypothesis, but it cannot prove a human outcome by itself."
        : "The source helps frame the claim, but it does not automatically make every version of the claim true.";
  return maxLength(`${source.evidenceSummary} ${studyContext}`, 300);
};

const hookFor = (claim: ExtractedClaim, grade: GradeResult) => {
  if (grade.verdict === "misleading" || grade.verdict === "overhyped") {
    return `${claim.peptideName} is being stretched past what the evidence says.`;
  }
  if (grade.verdict === "supported" && grade.evidenceGrade === "A") {
    return `${claim.peptideName} has real evidence, but the context matters.`;
  }
  if (grade.evidenceGrade === "D" || grade.evidenceGrade === "F" || grade.verdict === "unknown") {
    return `Before you save another ${claim.peptideName} post, check the claim.`;
  }
  return `${claim.peptideName} claims sound simple until you ask for receipts.`;
};

const claimQuestionFor = (claim: ExtractedClaim, grade: GradeResult) => {
  const outcome = claim.outcome || "the claimed result";
  if (/disease|cancer|tumou?r|arthritis|autoimmune|immune|inflammation/i.test(`${claim.claimText} ${outcome}`)) {
    return `So what does that mean? Is ${claim.peptideName} being framed like a disease fix, or is the evidence much narrower?`;
  }
  if (/injury|recovery|tendon|soft tissue|heal/i.test(`${claim.claimText} ${outcome}`)) {
    return `So what does that mean? Does ${claim.peptideName} actually fix injuries in humans, or is the claim ahead of the evidence?`;
  }
  if (/weight|fat|lipodystrophy|bodybuilding|body composition/i.test(`${claim.claimText} ${outcome}`)) {
    return `So what does that mean? Is this a broad body-composition claim, or only a narrow evidence-backed use?`;
  }
  if (grade.verdict === "supported" && grade.evidenceGrade === "A") {
    return `So what does that mean? The claim may be supported, but only if the context stays the same as the source.`;
  }
  return `So what does that mean? The real question is whether the exact claim matches the evidence, not whether the peptide is trending.`;
};

const verdictSummaryFor = (claim: ExtractedClaim, grade: GradeResult) => {
  if (grade.verdict === "supported" && grade.evidenceGrade === "A") {
    return "The strongest support is narrow. Do not turn it into a blanket wellness claim.";
  }
  if (grade.verdict === "misleading") {
    return "The online version goes beyond what the evidence can support.";
  }
  if (grade.verdict === "risky" || grade.verdict === "regulatory_concern") {
    return "This needs extra caution before anyone repeats or acts on it.";
  }
  if (grade.verdict === "unknown") {
    return "We do not have enough approved source material to call this proven.";
  }
  if (grade.verdict === "mostly_animal_evidence") {
    return "Animal or lab data can be useful, but it is not proof of a human result.";
  }
  if (grade.verdict === "promising_but_unproven") {
    return "There is signal worth watching, but the result is not settled.";
  }
  if (grade.verdict === "limited_evidence") {
    return `There is not enough strong human evidence to treat this ${claim.outcome} claim as settled.`;
  }
  return maxLength(grade.explanation, 138);
};

const verdictDetailFor = (claim: ExtractedClaim, grade: GradeResult, evidence: EvidenceItem[]) => {
  const source = topSource(evidence);
  if (grade.verdict === "supported" && grade.evidenceGrade === "A") {
    return "A high grade here means the exact claim has strong support. It does not mean adjacent wellness, bodybuilding, or self-treatment claims get the same grade.";
  }
  if (grade.verdict === "misleading" || grade.verdict === "overhyped") {
    return "The problem is not that every related idea is impossible. The problem is that the public claim makes the evidence sound stronger or broader than it is.";
  }
  if (grade.verdict === "limited_evidence") {
    return source
      ? "There is a source trail worth reading, but it does not yet prove the broad version of the claim people tend to repeat online."
      : "Without reviewed source material attached, the responsible answer is still: not enough evidence yet.";
  }
  if (grade.verdict === "mostly_animal_evidence") {
    return "Animal and lab findings can point researchers in a direction. They do not answer whether the same result happens safely in people.";
  }
  if (grade.verdict === "unknown") {
    return "Unknown does not mean false. It means the evidence attached to this claim is not strong enough to make a public call.";
  }
  return maxLength(grade.explanation, 190);
};

const evidenceTakeawayFor = (grade: GradeResult) => {
  const explanation = grade.explanation
    .replace(/\bPublic language should\b/i, "We should")
    .replace(/\. This\b/g, "; this")
    .replace(/\. The claim\b/g, "; the claim");
  return maxLength(explanation, 145);
};

const hashtags = "#peptides #factcheck #evidencebased #healthliteracy";

export const buildSocialVideoCopy = (
  claim: ExtractedClaim,
  grade: GradeResult,
  evidence: EvidenceItem[],
): SocialVideoCopy => {
  const claimLine = `Claim checked: ${normalizeClaim(claim)}`;
  const claimQuestion = claimQuestionFor(claim, grade);
  const verdictLabel = verdictLabels[grade.verdict] ?? sentenceCase(grade.verdict);
  const verdictSummary = verdictSummaryFor(claim, grade);
  const verdictDetail = verdictDetailFor(claim, grade, evidence);
  const evidenceTakeaway = evidenceTakeawayFor(grade);
  const gradeLine = `Grade ${grade.evidenceGrade}: ${gradeMeanings[grade.evidenceGrade]}.`;
  const sourceLabel = strongestSourceLabel(evidence);
  const sourceDetail = strongestSourceDetail(evidence);
  const sourcePreview = strongestSourcePreview(evidence);
  const safetyLine = "This is source context, not personal medical advice.";
  const finalTakeaway = `${claim.peptideName}: keep the claim narrow, read the source trail, and use the evidence to make more informed, science-based decisions with qualified medical guidance.`;
  const cta = "Read the sources before you share the claim";
  const hook = hookFor(claim, grade);
  const caveatLine =
    grade.evidenceGrade === "A"
      ? "Strong evidence for this exact context does not make every viral claim true."
      : "If the claim changes, the evidence grade can change too.";

  const reelScript = [
    hook,
    claimLine,
    claimQuestion,
    `${verdictLabel}. ${verdictSummary}`,
    `${gradeLine} ${verdictDetail}`,
    `Source trail: ${sourceLabel}.`,
    `${safetyLine} Full evidence card on Peptide Fact Checks.`,
  ].join(" ");

  const instagramCaption = [
    hook,
    "",
    claimLine,
    claimQuestion,
    `${verdictLabel}. ${verdictSummary}`,
    `${gradeLine} ${verdictDetail}`,
    `Source trail: ${sourceLabel}.`,
    safetyLine,
    "",
    DEFAULT_DISCLOSURE,
    "",
    hashtags,
  ].join("\n");

  const tiktokCaption = [
    `${claim.peptideName}: ${verdictLabel.toLowerCase()}.`,
    `Grade ${grade.evidenceGrade}. ${verdictSummary}`,
    "Full source trail on Peptide Fact Checks.",
  ].join(" ");

  const newsletterBrief = `${claim.peptideName}: ${verdictLabel}. ${claimLine} ${claimQuestion} Grade ${grade.evidenceGrade}. ${verdictSummary}`;

  return {
    hook,
    claimLine,
    claimQuestion,
    verdictLabel,
    verdictSummary,
    verdictDetail,
    evidenceTakeaway,
    gradeLine,
    caveatLine,
    sourceLabel,
    sourceDetail,
    sourcePreview,
    safetyLine,
    finalTakeaway,
    cta,
    reelScript,
    instagramCaption,
    tiktokCaption,
    newsletterBrief,
  };
};
