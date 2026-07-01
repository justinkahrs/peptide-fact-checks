export type EvidenceGrade = "A" | "B" | "C" | "D" | "F" | "R";

export type VerdictLabel =
  | "supported"
  | "promising_but_unproven"
  | "limited_evidence"
  | "mostly_animal_evidence"
  | "anecdotal_only"
  | "overhyped"
  | "unsupported"
  | "misleading"
  | "risky"
  | "regulatory_concern"
  | "unknown";

export type ClaimType =
  | "efficacy"
  | "safety"
  | "side_effect"
  | "legality"
  | "vendor_quality"
  | "mechanism"
  | "dosage"
  | "route"
  | "comparison"
  | "regulatory_status"
  | "cost_value"
  | "popularity_trend";

export type RiskLevel = "low" | "medium" | "high" | "critical";

export type SourceInput = {
  title: string;
  url?: string;
  body: string;
  platform: string;
  sourceType: string;
  author?: string;
  publishedAt?: string;
  metadata?: Record<string, unknown>;
};

export type PeptideEntity = {
  name: string;
  slug: string;
  aliases: string[];
  category: string;
  commonClaimedUses: string[];
};

export type ExtractedClaim = {
  peptideName: string;
  peptideSlug: string;
  claimText: string;
  claimType: ClaimType;
  outcome: string;
  population: string;
  riskLevel: RiskLevel;
  riskFlags: string[];
  confidenceScore: number;
  sourceType: string;
};

export type EvidenceSourceType =
  | "randomized_human_trial"
  | "non_randomized_human_study"
  | "case_report"
  | "animal_study"
  | "in_vitro_study"
  | "mechanistic_paper"
  | "review_article"
  | "regulatory_document"
  | "warning_letter"
  | "clinical_trial_registry"
  | "news_report"
  | "vendor_claim"
  | "anecdote"
  | "search_log";

export type EvidenceItem = {
  title: string;
  url: string;
  sourceType: EvidenceSourceType;
  publicationDate?: string;
  evidenceSummary: string;
  relevanceScore: number;
  qualityScore: number;
  humanStudy: boolean;
  animalStudy: boolean;
  inVitro: boolean;
  regulatoryDocument: boolean;
};

export type GradeResult = {
  evidenceGrade: EvidenceGrade;
  verdict: VerdictLabel;
  confidenceScore: number;
  explanation: string;
  riskLevel: RiskLevel;
  regulatoryRisk: "low" | "medium" | "high";
};

export type GeneratedContent = {
  articleTitle: string;
  articleBody: string;
  reelScript: string;
  instagramCaption: string;
  tiktokCaption: string;
  newsletterBrief: string;
  disclosureRequired: boolean;
  disclosureText?: string;
};

