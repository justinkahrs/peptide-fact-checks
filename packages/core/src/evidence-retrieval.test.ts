import {describe, expect, it, vi} from "vitest";
import type {ExtractedClaim} from "./types";
import {
  clinicalTrialsEvidenceSearchUrl,
  evidenceSearchExpression,
  pubMedEvidenceSearchUrl,
  pubMedSummariesToEvidence,
  retrieveEvidenceForClaim,
} from "./evidence-retrieval";

const ipamorelinClaim: ExtractedClaim = {
  peptideName: "Ipamorelin",
  peptideSlug: "ipamorelin",
  claimText: "Ipamorelin increases growth hormone release in human volunteers.",
  claimType: "mechanism",
  outcome: "growth hormone release",
  population: "human volunteers",
  riskLevel: "high",
  riskFlags: ["hormone_biomarker_claim"],
  confidenceScore: 70,
  sourceType: "workflow",
};

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: {"content-type": "application/json"},
  });

describe("evidence retrieval", () => {
  it("builds evidence-specific PubMed and ClinicalTrials.gov search URLs", () => {
    const expression = evidenceSearchExpression(ipamorelinClaim);
    const pubmedUrl = new URL(pubMedEvidenceSearchUrl(ipamorelinClaim, 4));
    const clinicalTrialsUrl = new URL(clinicalTrialsEvidenceSearchUrl(ipamorelinClaim, 2));

    expect(expression).toContain("\"Ipamorelin\"");
    expect(expression).toContain("growth");
    expect(pubmedUrl.searchParams.get("db")).toBe("pubmed");
    expect(pubmedUrl.searchParams.get("sort")).toBe("relevance");
    expect(pubmedUrl.searchParams.get("retmax")).toBe("4");
    expect(clinicalTrialsUrl.searchParams.get("query.term")).toContain("Ipamorelin");
    expect(clinicalTrialsUrl.searchParams.get("pageSize")).toBe("2");
  });

  it("classifies PubMed summaries into evidence items", () => {
    const evidence = pubMedSummariesToEvidence(ipamorelinClaim, {
      result: {
        uids: ["10496658", "123", "456", "789"],
        "10496658": {
          title: "Pharmacokinetic-pharmacodynamic modeling of ipamorelin, a growth hormone releasing peptide, in human volunteers.",
          fulljournalname: "Pharmaceutical research",
          pubdate: "1999 Sep",
          pubtype: ["Journal Article"],
        },
        "123": {
          title: "Ipamorelin receptor signaling in rat tissue.",
          fulljournalname: "Example Journal",
          pubdate: "2024",
          pubtype: ["Journal Article"],
        },
        "456": {
          title:
            "Determination of growth hormone releasing peptides metabolites in human urine after nasal administration of Ipamorelin.",
          fulljournalname: "Drug Testing and Analysis",
          pubdate: "2015 Apr",
          pubtype: ["Journal Article"],
        },
        "789": {
          title: "The GHSR agonist ipamorelin restores gastro-intestinal transit in postoperative ileus ferrets.",
          fulljournalname: "Example Veterinary Journal",
          pubdate: "2024 Jul",
          pubtype: ["Journal Article"],
        },
      },
    });

    expect(evidence).toHaveLength(4);
    expect(evidence[0]).toMatchObject({
      url: "https://pubmed.ncbi.nlm.nih.gov/10496658/",
      sourceType: "non_randomized_human_study",
      publicationDate: "1999-09-01",
      humanStudy: true,
      animalStudy: false,
    });
    expect(evidence[1]).toMatchObject({
      sourceType: "animal_study",
      publicationDate: "2024-01-01",
      humanStudy: false,
      animalStudy: true,
    });
    expect(evidence[2]).toMatchObject({
      sourceType: "non_randomized_human_study",
      humanStudy: true,
      animalStudy: false,
    });
    expect(evidence[3]).toMatchObject({
      sourceType: "animal_study",
      humanStudy: false,
      animalStudy: true,
    });
  });

  it("retrieves and ranks PubMed plus ClinicalTrials.gov evidence without live network access", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      const href = String(url);
      if (href.includes("esearch.fcgi")) {
        return jsonResponse({esearchresult: {idlist: ["10496658"]}});
      }
      if (href.includes("esummary.fcgi")) {
        return jsonResponse({
          result: {
            uids: ["10496658"],
            "10496658": {
              title: "Pharmacokinetic-pharmacodynamic modeling of ipamorelin, a growth hormone releasing peptide, in human volunteers.",
              fulljournalname: "Pharmaceutical research",
              pubdate: "1999 Sep",
              pubtype: ["Journal Article"],
            },
          },
        });
      }
      return jsonResponse({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCT00000001",
                briefTitle: "Ipamorelin endocrine response study",
              },
              statusModule: {
                overallStatus: "Completed",
                studyFirstPostDateStruct: {date: "2020-01-01"},
              },
              designModule: {
                studyType: "Interventional",
                phases: ["PHASE2"],
              },
              descriptionModule: {
                briefSummary: "Registry summary for an endocrine response study.",
              },
            },
          },
        ],
      });
    }) as unknown as typeof fetch;

    const evidence = await retrieveEvidenceForClaim(ipamorelinClaim, {
      fetchImpl,
      maxPubMedResults: 1,
      maxClinicalTrialResults: 1,
    });

    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(evidence.map((item) => item.url)).toEqual([
      "https://pubmed.ncbi.nlm.nih.gov/10496658/",
      "https://clinicaltrials.gov/study/NCT00000001",
    ]);
    expect(evidence[0]?.sourceType).toBe("non_randomized_human_study");
    expect(evidence[1]?.sourceType).toBe("clinical_trial_registry");
  });
});
