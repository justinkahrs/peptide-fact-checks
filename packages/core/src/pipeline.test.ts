import {describe, expect, it} from "vitest";
import {BPC157_DRY_RUN_SOURCE, TESAMORELIN_DRY_RUN_SOURCE} from "./fixtures";
import {detectRiskFlags, publishBlocksForClaim} from "./compliance";
import {extractClaims, gradeEvidence, retrieveEvidence, runDryRunPipeline} from "./pipeline";

describe("Peptide Fact Checks deterministic pipeline", () => {
  it("extracts an atomic tesamorelin claim and grades the labeled context", () => {
    const result = runDryRunPipeline(TESAMORELIN_DRY_RUN_SOURCE);

    expect(result.claims).toHaveLength(1);
    expect(result.claims[0]?.peptideSlug).toBe("tesamorelin");
    expect(result.grade?.evidenceGrade).toBe("A");
    expect(result.grade?.verdict).toBe("supported");
    expect(result.content?.articleBody).toContain("does not provide dosing");
  });

  it("flags dosing and injection chatter as high risk", () => {
    const claims = extractClaims(BPC157_DRY_RUN_SOURCE);
    const claim = claims[0];

    expect(claim?.riskLevel).toBe("high");
    expect(claim?.riskFlags).toContain("dosing_or_route_claim");
    expect(publishBlocksForClaim(claim!)).toContain(
      "High-risk claims require manual approval before publication.",
    );
  });

  it("does not turn dry-run placeholders into strong evidence", () => {
    const claim = extractClaims(BPC157_DRY_RUN_SOURCE)[0]!;
    const evidence = retrieveEvidence(claim);
    const grade = gradeEvidence(claim, evidence);

    expect(evidence[0]?.sourceType).toBe("search_log");
    expect(grade.evidenceGrade).toBe("D");
    expect(grade.verdict).toBe("unknown");
  });

  it("detects unsafe certainty language", () => {
    const flags = detectRiskFlags("This peptide cures disease with no side effects.");

    expect(flags).toContain("disease_treatment_claim");
    expect(flags).toContain("unsafe_certainty_language");
  });
});

