import {MVP_PEPTIDES} from "./constants";
import type {EvidenceItem, EvidenceSourceType, ExtractedClaim, PeptideEntity} from "./types";

export type EvidenceRetrievalOptions = {
  fetchImpl?: typeof fetch;
  maxPubMedResults?: number;
  maxClinicalTrialResults?: number;
};

type PubMedSearchResponse = {
  esearchresult?: {
    idlist?: string[];
  };
};

type PubMedSummaryResponse = {
  result?: Record<string, unknown> & {
    uids?: string[];
  };
};

type PubMedSummaryItem = {
  title?: string;
  fulljournalname?: string;
  pubdate?: string;
  pubtype?: string[];
};

type ClinicalTrialsResponse = {
  studies?: Array<{
    protocolSection?: {
      identificationModule?: {
        nctId?: string;
        briefTitle?: string;
        officialTitle?: string;
      };
      statusModule?: {
        overallStatus?: string;
        lastUpdatePostDateStruct?: {date?: string};
        studyFirstPostDateStruct?: {date?: string};
      };
      designModule?: {
        studyType?: string;
        phases?: string[];
      };
      descriptionModule?: {
        briefSummary?: string;
      };
    };
  }>;
};

const pubmedBaseUrl = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const clinicalTrialsBaseUrl = "https://clinicaltrials.gov/api/v2/studies";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let lastExternalRequestAt = 0;

const throttleExternalFetch = async (fetchImpl: typeof fetch) => {
  if (fetchImpl !== fetch) return;
  const elapsed = Date.now() - lastExternalRequestAt;
  if (elapsed < 375) {
    await sleep(375 - elapsed);
  }
  lastExternalRequestAt = Date.now();
};

const monthNumbers: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

const stopWords = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "for",
  "from",
  "in",
  "into",
  "is",
  "of",
  "or",
  "the",
  "to",
  "with",
]);

const normalizeWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();

const normalizePubDate = (value?: string) => {
  if (!value) return undefined;

  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const yearMonthMatch = trimmed.match(/^(\d{4})\s+([A-Za-z]{3,})/);
  if (yearMonthMatch) {
    const month = monthNumbers[yearMonthMatch[2]!.slice(0, 3).toLowerCase()];
    if (month) return `${yearMonthMatch[1]}-${month}-01`;
  }

  const yearMatch = trimmed.match(/^(\d{4})$/);
  if (yearMatch) return `${yearMatch[1]}-01-01`;

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 10);
};

const keywordTokens = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]+/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !stopWords.has(token));

const getPeptide = (claim: ExtractedClaim): PeptideEntity | undefined =>
  MVP_PEPTIDES.find((peptide) => peptide.slug === claim.peptideSlug);

const peptideSearchExpression = (claim: ExtractedClaim) => {
  const peptide = getPeptide(claim);
  const peptideTerms = [claim.peptideName, ...(peptide?.aliases ?? [])]
    .filter(Boolean)
    .filter((term) => term === claim.peptideName || term.length >= 4 || /\d/.test(term))
    .map((term) => `"${term.replaceAll('"', "")}"`);

  return peptideTerms.length > 1 ? `(${peptideTerms.join(" OR ")})` : peptideTerms[0];
};

export const evidenceSearchExpression = (claim: ExtractedClaim) => {
  const peptideExpression = peptideSearchExpression(claim);
  const outcomeTerms = [...new Set(keywordTokens(`${claim.outcome} ${claim.claimText}`))]
    .filter((term) => !claim.peptideName.toLowerCase().includes(term))
    .slice(0, 5);
  const outcomePhrase = claim.outcome ? `"${claim.outcome.replaceAll('"', "")}"` : null;
  const outcomeExpression = [outcomePhrase, ...outcomeTerms].filter(Boolean).join(" OR ");

  return outcomeExpression ? `${peptideExpression} AND (${outcomeExpression})` : peptideExpression ?? claim.peptideName;
};

const pubMedEvidenceSearchUrlForTerm = (term: string, maxResults = 6) => {
  const params = new URLSearchParams({
    db: "pubmed",
    term,
    retmode: "json",
    sort: "relevance",
    retmax: String(maxResults),
  });
  return `${pubmedBaseUrl}/esearch.fcgi?${params.toString()}`;
};

export const pubMedEvidenceSearchUrl = (claim: ExtractedClaim, maxResults = 6) =>
  pubMedEvidenceSearchUrlForTerm(evidenceSearchExpression(claim), maxResults);

export const pubMedEvidenceSummaryUrl = (ids: string[]) => {
  const params = new URLSearchParams({
    db: "pubmed",
    id: ids.join(","),
    retmode: "json",
  });
  return `${pubmedBaseUrl}/esummary.fcgi?${params.toString()}`;
};

export const clinicalTrialsEvidenceSearchUrl = (claim: ExtractedClaim, maxResults = 3) => {
  const params = new URLSearchParams({
    "query.term": evidenceSearchExpression(claim),
    format: "json",
    pageSize: String(maxResults),
  });
  return `${clinicalTrialsBaseUrl}?${params.toString()}`;
};

const fetchJson = async <T>(fetchImpl: typeof fetch, url: string): Promise<T> => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await throttleExternalFetch(fetchImpl);
    const response = await fetchImpl(url, {
      headers: {
        accept: "application/json",
        "user-agent": "Peptide Fact Checks evidence retrieval (peptidefactchecks.com)",
      },
    });

    if (response.ok) {
      return (await response.json()) as T;
    }

    if ((response.status === 429 || response.status === 503) && attempt < 2) {
      const retryAfter = Number(response.headers.get("retry-after"));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 750 * (attempt + 1));
      continue;
    }

    throw new Error(`Evidence retrieval request failed ${response.status}: ${url}`);
  }

  throw new Error(`Evidence retrieval request failed after retries: ${url}`);
};

const classifyPubMedRecord = (item: PubMedSummaryItem): EvidenceSourceType => {
  const text = `${item.title ?? ""} ${(item.pubtype ?? []).join(" ")} ${item.fulljournalname ?? ""}`.toLowerCase();

  if (/meta-analysis|systematic review|review/.test(text)) return "review_article";
  if (/randomized|placebo-controlled|double-blind|phase 2|phase ii|phase 3|phase iii|clinical trial/.test(text)) {
    return "randomized_human_trial";
  }
  if (/case report|case-report/.test(text)) return "case_report";
  if (/\b(rat|rats|mouse|mice|murine|animal|animals|ovariectomy|canine|rabbit|rabbits|ferret|ferrets)\b/.test(text)) {
    return "animal_study";
  }
  if (/\b(in vitro|cell line|cellular|fibroblast|keratinocyte|culture)\b/.test(text)) return "in_vitro_study";
  if (/\b(human|volunteer|volunteers|patient|patients|men|women|adult|adults)\b/.test(text)) {
    return "non_randomized_human_study";
  }
  if (/mechanism|pathway|receptor|binding|signaling|molecular/.test(text)) return "mechanistic_paper";
  return "mechanistic_paper";
};

const humanStudyForSourceType = (sourceType: EvidenceSourceType, item: PubMedSummaryItem) => {
  if (["randomized_human_trial", "non_randomized_human_study", "case_report"].includes(sourceType)) return true;
  const text = `${item.title ?? ""} ${(item.pubtype ?? []).join(" ")}`.toLowerCase();
  return /\b(human|volunteer|volunteers|patient|patients|men|women|adult|adults|clinical)\b/.test(text) && sourceType !== "animal_study";
};

const qualityForSourceType = (sourceType: EvidenceSourceType) => {
  switch (sourceType) {
    case "randomized_human_trial":
      return 88;
    case "non_randomized_human_study":
      return 74;
    case "review_article":
      return 68;
    case "clinical_trial_registry":
      return 62;
    case "case_report":
      return 56;
    case "animal_study":
      return 48;
    case "in_vitro_study":
      return 42;
    case "mechanistic_paper":
      return 50;
    default:
      return 45;
  }
};

const relevanceScoreForTitle = (claim: ExtractedClaim, title: string, base = 45) => {
  const haystack = title.toLowerCase();
  const peptide = getPeptide(claim);
  const peptideHit = [claim.peptideName, ...(peptide?.aliases ?? [])].some((term) =>
    haystack.includes(term.toLowerCase()),
  );
  const tokens = [...new Set(keywordTokens(`${claim.outcome} ${claim.claimText}`))].slice(0, 10);
  const hits = tokens.filter((token) => haystack.includes(token)).length;
  return Math.min(98, base + (peptideHit ? 25 : 0) + hits * 5);
};

export const pubMedSummariesToEvidence = (
  claim: ExtractedClaim,
  summary: PubMedSummaryResponse,
): EvidenceItem[] => {
  const uids = summary.result?.uids ?? [];

  return uids.flatMap((uid) => {
    const item = summary.result?.[uid] as PubMedSummaryItem | undefined;
    if (!item?.title) return [];

    const title = normalizeWhitespace(item.title.replace(/\.$/, ""));
    const sourceType = classifyPubMedRecord(item);
    const publicationDate = normalizePubDate(item.pubdate);
    const journal = item.fulljournalname ? normalizeWhitespace(item.fulljournalname) : "PubMed";

    const evidence: EvidenceItem = {
      title,
      url: `https://pubmed.ncbi.nlm.nih.gov/${uid}/`,
      sourceType,
      evidenceSummary: normalizeWhitespace(
        `Candidate PubMed evidence for ${claim.peptideName} / ${claim.outcome}: ${title}. Journal: ${journal}. This source supports evidence review and should not be treated as dosing guidance or personalized medical advice.`,
      ),
      relevanceScore: relevanceScoreForTitle(claim, title, 42),
      qualityScore: qualityForSourceType(sourceType),
      humanStudy: humanStudyForSourceType(sourceType, item),
      animalStudy: sourceType === "animal_study",
      inVitro: sourceType === "in_vitro_study",
      regulatoryDocument: false,
    };

    if (publicationDate) evidence.publicationDate = publicationDate;
    return [evidence];
  });
};

export const clinicalTrialsToEvidence = (
  claim: ExtractedClaim,
  response: ClinicalTrialsResponse,
): EvidenceItem[] =>
  (response.studies ?? []).flatMap((study) => {
    const protocol = study.protocolSection;
    const nctId = protocol?.identificationModule?.nctId;
    const title = protocol?.identificationModule?.briefTitle ?? protocol?.identificationModule?.officialTitle;

    if (!nctId || !title) return [];

    const status = protocol?.statusModule?.overallStatus;
    const firstPosted =
      protocol?.statusModule?.lastUpdatePostDateStruct?.date ??
      protocol?.statusModule?.studyFirstPostDateStruct?.date;
    const phase = protocol?.designModule?.phases?.join(", ");
    const summary = protocol?.descriptionModule?.briefSummary;

    const evidence: EvidenceItem = {
      title: normalizeWhitespace(title),
      url: `https://clinicaltrials.gov/study/${nctId}`,
      sourceType: "clinical_trial_registry",
      evidenceSummary: normalizeWhitespace(
        [
          `ClinicalTrials.gov registry record for ${claim.peptideName} / ${claim.outcome}.`,
          status ? `Status: ${status}.` : null,
          phase ? `Phase: ${phase}.` : null,
          summary,
        ]
          .filter(Boolean)
          .join(" "),
      ),
      relevanceScore: relevanceScoreForTitle(claim, title, 38),
      qualityScore: status?.toLowerCase() === "completed" ? 64 : 56,
      humanStudy: true,
      animalStudy: false,
      inVitro: false,
      regulatoryDocument: false,
    };

    if (firstPosted) evidence.publicationDate = firstPosted;
    return [evidence];
  });

const knownRegulatoryEvidence = (claim: ExtractedClaim): EvidenceItem[] => {
  const lower = `${claim.peptideName} ${claim.claimText} ${claim.outcome}`.toLowerCase();

  if (!lower.includes("tesamorelin")) return [];

  return [
    {
      title: "EGRIFTA SV prescribing information",
      url: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/022505s012s013lbl.pdf",
      sourceType: "regulatory_document",
      publicationDate: "2019-01-01",
      evidenceSummary:
        "FDA prescribing information frames tesamorelin use around HIV-associated lipodystrophy and states that it is not indicated for weight-loss management.",
      relevanceScore: lower.includes("weight loss") ? 98 : 90,
      qualityScore: 95,
      humanStudy: true,
      animalStudy: false,
      inVitro: false,
      regulatoryDocument: true,
    },
  ];
};

const dedupeAndRankEvidence = (evidence: EvidenceItem[]) => {
  const byUrl = new Map<string, EvidenceItem>();
  for (const item of evidence) {
    const current = byUrl.get(item.url);
    if (!current || item.relevanceScore + item.qualityScore > current.relevanceScore + current.qualityScore) {
      byUrl.set(item.url, item);
    }
  }

  return [...byUrl.values()]
    .filter((item) => item.regulatoryDocument || item.relevanceScore >= 55)
    .sort(
      (left, right) =>
        right.relevanceScore - left.relevanceScore ||
        right.qualityScore - left.qualityScore ||
        left.title.localeCompare(right.title),
    );
};

export const retrieveEvidenceForClaim = async (
  claim: ExtractedClaim,
  {
    fetchImpl = fetch,
    maxPubMedResults = 8,
    maxClinicalTrialResults = 3,
  }: EvidenceRetrievalOptions = {},
): Promise<EvidenceItem[]> => {
  const evidence: EvidenceItem[] = [...knownRegulatoryEvidence(claim)];

  const targetedPubmedSearch = await fetchJson<PubMedSearchResponse>(
    fetchImpl,
    pubMedEvidenceSearchUrl(claim, maxPubMedResults),
  );
  let pubmedIds = targetedPubmedSearch.esearchresult?.idlist ?? [];
  if (pubmedIds.length === 0) {
    const broadPubmedSearch = await fetchJson<PubMedSearchResponse>(
      fetchImpl,
      pubMedEvidenceSearchUrlForTerm(peptideSearchExpression(claim) ?? claim.peptideName, maxPubMedResults),
    );
    pubmedIds = broadPubmedSearch.esearchresult?.idlist ?? [];
  }
  if (pubmedIds.length > 0) {
    const pubmedSummary = await fetchJson<PubMedSummaryResponse>(
      fetchImpl,
      pubMedEvidenceSummaryUrl(pubmedIds),
    );
    evidence.push(...pubMedSummariesToEvidence(claim, pubmedSummary));
  }

  const clinicalTrials = await fetchJson<ClinicalTrialsResponse>(
    fetchImpl,
    clinicalTrialsEvidenceSearchUrl(claim, maxClinicalTrialResults),
  );
  evidence.push(...clinicalTrialsToEvidence(claim, clinicalTrials));

  return dedupeAndRankEvidence(evidence);
};
