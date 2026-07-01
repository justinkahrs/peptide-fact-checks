import {describe, expect, it, vi} from "vitest";
import type {PeptideEntity} from "./types";
import {
  clinicalTrialsSearchUrl,
  clinicalTrialsToSources,
  discoverPeptideResearchSources,
  extractPeptideCandidates,
  pubMedEmergingPeptideSearchUrl,
  pubMedSearchUrl,
  pubMedSummariesToSources,
} from "./source-discovery";

const peptide: PeptideEntity = {
  name: "Tesamorelin",
  slug: "tesamorelin",
  aliases: ["TH9507"],
  category: "growth hormone releasing hormone analog",
  commonClaimedUses: ["visceral fat reduction"],
};

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: {"content-type": "application/json"},
  });

describe("source discovery", () => {
  it("builds source API URLs around peptide names and aliases", () => {
    const pubmedUrl = new URL(pubMedSearchUrl(peptide, 3));
    const clinicalTrialsUrl = new URL(clinicalTrialsSearchUrl(peptide, 4));

    expect(pubmedUrl.searchParams.get("db")).toBe("pubmed");
    expect(pubmedUrl.searchParams.get("retmax")).toBe("3");
    expect(pubmedUrl.searchParams.get("term")).toBe("\"Tesamorelin\" OR \"TH9507\"");
    expect(clinicalTrialsUrl.searchParams.get("query.term")).toBe("\"Tesamorelin\" OR \"TH9507\"");
    expect(clinicalTrialsUrl.searchParams.get("pageSize")).toBe("4");
  });

  it("maps PubMed summaries into source records with database-safe dates", () => {
    const sources = pubMedSummariesToSources(peptide, {
      result: {
        uids: ["123"],
        "123": {
          title: "Tesamorelin and visceral adipose tissue.",
          fulljournalname: "Journal of Clinical Endocrinology",
          pubdate: "2025 Jan",
          authors: [{name: "Researcher A"}],
        },
      },
    });

    expect(sources).toHaveLength(1);
    expect(sources[0]).toMatchObject({
      title: "Tesamorelin and visceral adipose tissue",
      url: "https://pubmed.ncbi.nlm.nih.gov/123/",
      platform: "pubmed",
      sourceType: "pubmed_article",
      author: "Researcher A",
      publishedAt: "2025-01-01",
    });
    expect(sources[0]?.metadata).toMatchObject({
      peptideSlug: "tesamorelin",
      credibilityCategory: "peer_reviewed",
    });
  });

  it("maps ClinicalTrials.gov studies into registry source records", () => {
    const sources = clinicalTrialsToSources(peptide, {
      studies: [
        {
          protocolSection: {
            identificationModule: {
              nctId: "NCT00000001",
              briefTitle: "Tesamorelin registry study",
            },
            statusModule: {
              overallStatus: "Recruiting",
              lastUpdatePostDateStruct: {date: "2026-06-15"},
            },
            descriptionModule: {
              briefSummary: "A registry description for a tesamorelin study.",
            },
            armsInterventionsModule: {
              interventions: [{name: "Tesamorelin", type: "Drug"}],
            },
          },
        },
      ],
    });

    expect(sources).toHaveLength(1);
    expect(sources[0]).toMatchObject({
      title: "Tesamorelin registry study",
      url: "https://clinicaltrials.gov/study/NCT00000001",
      platform: "clinicaltrials",
      sourceType: "clinical_trial_registry",
      publishedAt: "2026-06-15",
    });
    expect(sources[0]?.body).toContain("Status: Recruiting.");
    expect(sources[0]?.metadata).toMatchObject({
      nctId: "NCT00000001",
      credibilityCategory: "clinical_registry",
    });
  });

  it("discovers and deduplicates research sources without live network access", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      const href = String(url);
      if (href.includes("esearch.fcgi")) {
        return jsonResponse({esearchresult: {idlist: ["123"]}});
      }
      if (href.includes("esummary.fcgi")) {
        return jsonResponse({
          result: {
            uids: ["123"],
            "123": {
              title: "Tesamorelin clinical context.",
              fulljournalname: "Example Journal",
              pubdate: "2026",
            },
          },
        });
      }
      return jsonResponse({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCT00000002",
                briefTitle: "Tesamorelin trial record",
              },
              statusModule: {
                studyFirstPostDateStruct: {date: "2026-01-10"},
              },
            },
          },
        ],
      });
    }) as unknown as typeof fetch;

    const sources = await discoverPeptideResearchSources({
      peptides: [peptide],
      maxPerPeptide: 1,
      fetchImpl,
    });

    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sources.map((source) => source.url)).toEqual([
      "https://pubmed.ncbi.nlm.nih.gov/123/",
      "https://clinicaltrials.gov/study/NCT00000002",
    ]);
    expect(sources[0]?.publishedAt).toBe("2026-01-01");
  });

  it("extracts emerging peptide candidates from source text", () => {
    const candidates = extractPeptideCandidates(
      "A clinical update describes CJC-1295, LL-37 peptide, and retatrutide effects in metabolic outcomes.",
    );

    expect(candidates.map((candidate) => candidate.slug)).toEqual(
      expect.arrayContaining(["cjc-1295", "ll-37", "retatrutide"]),
    );
    expect(candidates.find((candidate) => candidate.slug === "retatrutide")?.category).toBe(
      "metabolic peptide or peptide analog",
    );
  });

  it("can include broad emerging peptide discovery sources", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      const href = String(url);
      if (href.includes("esearch.fcgi")) {
        const term = new URL(href).searchParams.get("term") ?? "";
        return jsonResponse({esearchresult: {idlist: term.includes("Title/Abstract") ? ["123"] : []}});
      }
      if (href.includes("esummary.fcgi")) {
        return jsonResponse({
          result: {
            uids: ["123"],
            "123": {
              title: "CJC-1295 peptide clinical context.",
              fulljournalname: "Example Journal",
              pubdate: "2026",
            },
          },
        });
      }
      return jsonResponse({studies: []});
    }) as unknown as typeof fetch;

    const url = new URL(pubMedEmergingPeptideSearchUrl(7));
    expect(url.searchParams.get("retmax")).toBe("7");

    const sources = await discoverPeptideResearchSources({
      peptides: [],
      includeEmergingPeptides: true,
      maxEmergingSources: 1,
      fetchImpl,
    });

    expect(sources[0]?.metadata?.["candidatePeptides"]).toEqual(
      expect.arrayContaining([expect.objectContaining({slug: "cjc-1295"})]),
    );
  });
});
