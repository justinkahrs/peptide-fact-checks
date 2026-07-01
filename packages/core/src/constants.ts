import type {PeptideEntity} from "./types";

export const DEFAULT_DISCLOSURE =
  "Disclosure: Some links may be affiliate links. Peptide Fact Checks may earn a commission if you use them. That does not affect evidence grades, verdicts, or vendor transparency notes.";

export const MVP_PEPTIDES: PeptideEntity[] = [
  {
    name: "BPC-157",
    slug: "bpc-157",
    aliases: ["BPC 157", "Body Protection Compound 157"],
    category: "research peptide",
    commonClaimedUses: ["injury recovery", "gut health", "tendon healing"],
  },
  {
    name: "TB-500",
    slug: "tb-500",
    aliases: ["TB500", "Thymosin beta-4 fragment"],
    category: "research peptide",
    commonClaimedUses: ["recovery", "soft tissue repair"],
  },
  {
    name: "GHK-Cu",
    slug: "ghk-cu",
    aliases: ["GHK Cu", "Copper peptide"],
    category: "cosmetic peptide",
    commonClaimedUses: ["skin appearance", "hair appearance"],
  },
  {
    name: "MOTS-c",
    slug: "mots-c",
    aliases: ["MOTSc", "MOTS c"],
    category: "mitochondrial peptide",
    commonClaimedUses: ["metabolic health", "exercise performance"],
  },
  {
    name: "Semax",
    slug: "semax",
    aliases: ["NA Semax", "N-Acetyl Semax"],
    category: "nootropic peptide",
    commonClaimedUses: ["focus", "cognition"],
  },
  {
    name: "Epitalon",
    slug: "epitalon",
    aliases: ["Epithalon", "Epithalamin"],
    category: "longevity peptide",
    commonClaimedUses: ["aging", "sleep"],
  },
  {
    name: "Ipamorelin",
    slug: "ipamorelin",
    aliases: ["IPA"],
    category: "growth hormone secretagogue",
    commonClaimedUses: ["body composition", "recovery"],
  },
  {
    name: "Sermorelin",
    slug: "sermorelin",
    aliases: ["GRF 1-29", "GHRH 1-29"],
    category: "growth hormone releasing hormone analog",
    commonClaimedUses: ["growth hormone stimulation"],
  },
  {
    name: "Tesamorelin",
    slug: "tesamorelin",
    aliases: ["Egrifta", "Egrifta SV", "Egrifta WR"],
    category: "FDA-approved prescription peptide analog",
    commonClaimedUses: ["HIV-associated lipodystrophy"],
  },
  {
    name: "Melanotan II",
    slug: "melanotan-ii",
    aliases: ["MT-II", "Melanotan 2"],
    category: "melanocortin peptide",
    commonClaimedUses: ["tanning", "sexual function"],
  },
];

export const DISEASE_TERMS = [
  "cancer",
  "diabetes",
  "depression",
  "anxiety",
  "infertility",
  "obesity",
  "heart disease",
  "cardiovascular",
  "pediatric",
  "disease",
  "tumor",
  "arthritis",
  "autoimmune",
  "alzheimer",
  "parkinson",
];

export const DOSING_TERMS = [
  "dose",
  "dosage",
  "mg",
  "mcg",
  "iu",
  "cycle",
  "protocol",
  "stack",
  "inject",
  "injection",
  "subcutaneous",
  "reconstitute",
  "vial",
];

export const REGULATORY_TERMS = [
  "fda",
  "approved",
  "legal",
  "illegal",
  "prescription",
  "compounded",
  "research use only",
  "warning letter",
  "banned",
  "restricted",
];
