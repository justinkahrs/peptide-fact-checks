import {DEFAULT_DISCLOSURE, MVP_PEPTIDES} from "@peptidecheck/core";

export const fallbackPeptides = MVP_PEPTIDES.map((peptide) => ({
  ...peptide,
  common_claims: peptide.commonClaimedUses,
  regulatory_notes:
    peptide.slug === "tesamorelin"
      ? "FDA labeling supports a narrow approved indication; broader claims still require review."
      : "Regulatory review required before publishing consumer-facing claims.",
  safety_notes: "Avoid dosing, injection, self-administration, and treatment recommendation language.",
  evidence_summary:
    peptide.slug === "tesamorelin"
      ? "Supported only inside the labeled HIV-associated lipodystrophy context."
      : "Evidence review pending.",
  status: peptide.slug === "tesamorelin" ? "published" : "approved",
  last_reviewed: peptide.slug === "tesamorelin" ? new Date().toISOString().slice(0, 10) : null,
  published_claim_count: peptide.slug === "tesamorelin" ? 1 : 0,
}));

export const fallbackClaims = [
  {
    id: "fallback-tesamorelin",
    slug: "tesamorelin-hiv-lipodystrophy-abdominal-fat",
    peptide_name: "Tesamorelin",
    peptide_slug: "tesamorelin",
    claim_text:
      "Tesamorelin reduces excess abdominal fat in adults with HIV-associated lipodystrophy.",
    claim_type: "efficacy",
    outcome: "abdominal fat reduction in HIV-associated lipodystrophy",
    population: "adults with HIV-associated lipodystrophy",
    evidence_grade: "A",
    verdict: "supported",
    confidence_score: 92,
    risk_level: "medium",
    regulatory_risk: "medium",
    last_reviewed: new Date().toISOString().slice(0, 10),
    reviewer_notes:
      "Approved only within the narrow FDA-labeled context. Do not generalize to ordinary weight loss.",
    evidence: [
      {
        title: "EGRIFTA WR prescribing information",
        url: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/022505s020lbl.pdf",
        source_type: "regulatory_document",
        publication_date: "2025-01-01",
        summary:
          "FDA labeling states that EGRIFTA WR is indicated for reducing excess abdominal fat in HIV-infected adults with lipodystrophy and is not indicated for weight loss management.",
        quality_score: 95,
      },
    ],
  },
];

export const fallbackVendors = [
  {
    slug: "transparent-testing-lab-index",
    name: "Transparent Testing Lab Index",
    website: "https://peptidefactchecks.com/vendors/transparent-testing-lab-index",
    affiliate_status: "none",
    sponsor_status: "none",
    coa_available: true,
    third_party_testing: true,
    batch_testing: true,
    public_claim_risk: "low",
    regulatory_risk: "low",
    risk_label: "no_affiliate_relationship",
    editorial_score: 88,
    last_reviewed: new Date().toISOString().slice(0, 10),
    reviewer_notes: "Educational placeholder for testing transparency reviews.",
  },
  {
    slug: "coa-literacy-resource",
    name: "COA Literacy Resource",
    website: "https://peptidefactchecks.com/vendors/coa-literacy-resource",
    affiliate_status: "none",
    sponsor_status: "none",
    coa_available: true,
    third_party_testing: true,
    batch_testing: true,
    public_claim_risk: "low",
    regulatory_risk: "low",
    risk_label: "no_affiliate_relationship",
    editorial_score: 91,
    last_reviewed: new Date().toISOString().slice(0, 10),
    reviewer_notes: "Non-affiliate educational resource.",
  },
];

export const fallbackDisclosure = DEFAULT_DISCLOSURE;

