import {DISEASE_TERMS, DOSING_TERMS, REGULATORY_TERMS} from "./constants";
import type {ExtractedClaim, RiskLevel} from "./types";

const containsAny = (text: string, terms: string[]) => {
  const lower = text.toLowerCase();
  return terms.some((term) => lower.includes(term));
};

export const detectRiskFlags = (text: string): string[] => {
  const flags: string[] = [];

  if (containsAny(text, DISEASE_TERMS)) {
    flags.push("disease_treatment_claim");
  }

  if (containsAny(text, DOSING_TERMS)) {
    flags.push("dosing_or_route_claim");
  }

  if (containsAny(text, REGULATORY_TERMS)) {
    flags.push("regulatory_claim");
  }

  if (/buy|coupon|discount|vendor|lab|coa|certificate/i.test(text)) {
    flags.push("vendor_or_affiliate_claim");
  }

  if (/safe and effective|no side effects|guaranteed|miracle|cure/i.test(text)) {
    flags.push("unsafe_certainty_language");
  }

  return flags;
};

export const riskLevelForFlags = (flags: string[]): RiskLevel => {
  if (flags.includes("unsafe_certainty_language")) return "critical";
  if (
    flags.includes("disease_treatment_claim") ||
    flags.includes("dosing_or_route_claim") ||
    flags.includes("regulatory_claim")
  ) {
    return "high";
  }
  if (flags.includes("vendor_or_affiliate_claim")) return "medium";
  return "low";
};

export const publishBlocksForClaim = (claim: Pick<ExtractedClaim, "riskLevel" | "riskFlags">) => {
  const blocks: string[] = [];

  if (claim.riskLevel === "high" || claim.riskLevel === "critical") {
    blocks.push("High-risk claims require manual approval before publication.");
  }

  if (claim.riskFlags.includes("dosing_or_route_claim")) {
    blocks.push("Dosing, route, injection, cycling, or self-administration instructions cannot be published.");
  }

  if (claim.riskFlags.includes("unsafe_certainty_language")) {
    blocks.push("Unsafe certainty language must be rewritten before review.");
  }

  return blocks;
};

