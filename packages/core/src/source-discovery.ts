import {MVP_PEPTIDES} from "./constants";
import type {PeptideEntity, SourceInput} from "./types";

export type SourceDiscoveryOptions = {
  peptides?: PeptideEntity[];
  maxPerPeptide?: number;
  includeEmergingPeptides?: boolean;
  maxEmergingSources?: number;
  fetchImpl?: typeof fetch;
};

export type DiscoveredPeptideCandidate = PeptideEntity & {
  discoveryConfidence: number;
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
        lastUpdatePostDateStruct?: {
          date?: string;
        };
        studyFirstPostDateStruct?: {
          date?: string;
        };
      };
      descriptionModule?: {
        briefSummary?: string;
      };
      armsInterventionsModule?: {
        interventions?: Array<{
          name?: string;
          type?: string;
        }>;
      };
    };
  }>;
};

const pubmedBaseUrl = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const clinicalTrialsBaseUrl = "https://clinicaltrials.gov/api/v2/studies";

const normalizeWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();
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

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 96);

const peptideCandidateStopWords = new Set([
  "abstract",
  "adult",
  "adults",
  "agonist",
  "analog",
  "analogue",
  "analysis",
  "case",
  "clinical",
  "compound",
  "control",
  "disease",
  "effect",
  "effects",
  "growth",
  "hormone",
  "human",
  "humans",
  "inhibitor",
  "insulin",
  "journal",
  "method",
  "patient",
  "patients",
  "peptide",
  "peptides",
  "phase",
  "placebo",
  "protein",
  "randomized",
  "receptor",
  "release",
  "research",
  "review",
  "safety",
  "study",
  "trial",
  "treatment",
]);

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

const normalizePubDate = (value?: string) => {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return trimmed;
  }

  const yearMonthMatch = trimmed.match(/^(\d{4})\s+([A-Za-z]{3,})/);
  if (yearMonthMatch) {
    const month = monthNumbers[yearMonthMatch[2]!.slice(0, 3).toLowerCase()];
    if (month) {
      return `${yearMonthMatch[1]}-${month}-01`;
    }
  }

  const yearMatch = trimmed.match(/^(\d{4})$/);
  if (yearMatch) {
    return `${yearMatch[1]}-01-01`;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 10);
};

const dedupeByUrl = (sources: SourceInput[]) => {
  const seen = new Set<string>();
  const unique: SourceInput[] = [];

  for (const source of sources) {
    const key = source.url ?? `${source.platform}:${source.title}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    unique.push(source);
  }

  return unique;
};

export const peptideSearchExpression = (peptide: PeptideEntity) => {
  const terms = [peptide.name, ...peptide.aliases]
    .filter(Boolean)
    .map((term) => `"${term.replaceAll('"', "")}"`);

  return terms.join(" OR ");
};

export const pubMedSearchUrl = (peptide: PeptideEntity, maxPerPeptide = 5) => {
  const params = new URLSearchParams({
    db: "pubmed",
    term: peptideSearchExpression(peptide),
    retmode: "json",
    sort: "pub date",
    retmax: String(maxPerPeptide),
  });
  return `${pubmedBaseUrl}/esearch.fcgi?${params.toString()}`;
};

export const pubMedSummaryUrl = (ids: string[]) => {
  const params = new URLSearchParams({
    db: "pubmed",
    id: ids.join(","),
    retmode: "json",
  });
  return `${pubmedBaseUrl}/esummary.fcgi?${params.toString()}`;
};

export const clinicalTrialsSearchUrl = (peptide: PeptideEntity, maxPerPeptide = 5) => {
  const params = new URLSearchParams({
    "query.term": peptideSearchExpression(peptide),
    format: "json",
    pageSize: String(maxPerPeptide),
  });
  return `${clinicalTrialsBaseUrl}?${params.toString()}`;
};

export const pubMedEmergingPeptideSearchUrl = (maxResults = 25) => {
  const params = new URLSearchParams({
    db: "pubmed",
    term: '("peptide"[Title/Abstract] OR "peptides"[Title/Abstract]) AND ("humans"[MeSH Terms] OR "clinical trial"[Publication Type] OR "review"[Publication Type] OR "Journal Article"[Publication Type])',
    retmode: "json",
    sort: "pub date",
    retmax: String(maxResults),
  });
  return `${pubmedBaseUrl}/esearch.fcgi?${params.toString()}`;
};

export const clinicalTrialsEmergingPeptideSearchUrl = (maxResults = 25) => {
  const params = new URLSearchParams({
    "query.term": "peptide",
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
        "user-agent": "Peptide Fact Checks source discovery (peptidefactchecks.com)",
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

    throw new Error(`Source discovery request failed ${response.status}: ${url}`);
  }

  throw new Error(`Source discovery request failed after retries: ${url}`);
};

export const pubMedSummariesToSources = (
  peptide: PeptideEntity,
  summary: PubMedSummaryResponse,
): SourceInput[] => {
  const uids = summary.result?.uids ?? [];

  return uids.flatMap((uid) => {
    const item = summary.result?.[uid] as
      | {
          title?: string;
          fulljournalname?: string;
          pubdate?: string;
          authors?: Array<{name?: string}>;
        }
      | undefined;

    if (!item?.title) {
      return [];
    }

    const title = normalizeWhitespace(item.title.replace(/\.$/, ""));
    const journal = item.fulljournalname ? normalizeWhitespace(item.fulljournalname) : "PubMed";
    const publishedAt = normalizePubDate(item.pubdate ? String(item.pubdate) : undefined);

    const source: SourceInput = {
      title,
      url: `https://pubmed.ncbi.nlm.nih.gov/${uid}/`,
      body: normalizeWhitespace(`${title}. Journal: ${journal}. Published: ${publishedAt ?? "unknown"}.`),
      platform: "pubmed",
      sourceType: "pubmed_article",
      metadata: {
        peptideName: peptide.name,
        peptideSlug: peptide.slug,
        pubmedId: uid,
        sourceGroup: "research",
        credibilityCategory: "peer_reviewed",
      },
    };

    const author = item.authors?.[0]?.name;
    if (author) source.author = author;
    if (publishedAt) source.publishedAt = publishedAt;

    return [source];
  });
};

const normalizeCandidateName = (value: string) => {
  const normalized = value
    .replace(/\bpeptide\b/gi, "")
    .replace(/\banalog(?:ue)?\b/gi, "")
    .replace(/\s+/g, " ")
    .replace(/(^[-\s]+|[-\s]+$)/g, "")
    .trim();
  return /^[a-z]/.test(normalized) ? `${normalized[0]!.toUpperCase()}${normalized.slice(1)}` : normalized;
};

const isCandidateName = (value: string) => {
  const normalized = normalizeCandidateName(value);
  if (normalized.length < 3 || normalized.length > 42) return false;
  const lower = normalized.toLowerCase();
  if (peptideCandidateStopWords.has(lower)) return false;
  if (/^(?:[ivx]+|[0-9]+)$/i.test(normalized)) return false;
  if (/^(?:[A-Z][a-z]+\s){3,}[A-Z][a-z]+$/.test(normalized)) return false;
  return /[a-zA-Z]/.test(normalized);
};

const candidateCategory = (name: string) => {
  const lower = name.toLowerCase();
  if (/glp|glucagon|semaglutide|tirzepatide|retatrutide|amylin/.test(lower)) {
    return "metabolic peptide or peptide analog";
  }
  if (/growth|ghrh|ghrp|cjc|sermorelin|ipamorelin/.test(lower)) {
    return "growth hormone axis peptide";
  }
  if (/copper|ghk|skin|collagen/.test(lower)) {
    return "cosmetic peptide";
  }
  return "auto-discovered peptide candidate";
};

const candidateCommonClaims = (sourceText: string) => {
  const lower = sourceText.toLowerCase();
  const claims: string[] = [];
  if (/obesity|weight|glucose|diabetes|metabolic|fat/.test(lower)) claims.push("metabolic health");
  if (/skin|hair|wrinkle|wound|collagen/.test(lower)) claims.push("skin or tissue appearance");
  if (/muscle|recovery|injury|tendon|repair/.test(lower)) claims.push("recovery");
  if (/cognition|brain|memory|focus|neuro/.test(lower)) claims.push("cognition");
  if (/cancer|tumor|immune|inflammation|disease/.test(lower)) claims.push("disease-adjacent claim review");
  return claims.length ? [...new Set(claims)] : ["general peptide claim review"];
};

export const extractPeptideCandidates = (text: string): DiscoveredPeptideCandidate[] => {
  const normalizedText = normalizeWhitespace(text);
  const candidates = new Map<string, DiscoveredPeptideCandidate>();

  const addCandidate = (rawName: string, confidence: number) => {
    const name = normalizeCandidateName(rawName);
    if (!isCandidateName(name)) return;
    const slug = slugify(name);
    if (!slug || peptideCandidateStopWords.has(slug.replaceAll("-", " "))) return;
    const existing = candidates.get(slug);
    const candidate: DiscoveredPeptideCandidate = {
      name,
      slug,
      aliases: [],
      category: candidateCategory(name),
      commonClaimedUses: candidateCommonClaims(normalizedText),
      discoveryConfidence: confidence,
    };
    if (!existing || candidate.discoveryConfidence > existing.discoveryConfidence) {
      candidates.set(slug, candidate);
    }
  };

  for (const match of normalizedText.matchAll(/\b[A-Z]{2,8}(?:[- ][A-Z0-9]{1,8})+\b/g)) {
    addCandidate(match[0]!, 72);
  }
  for (const match of normalizedText.matchAll(/\b[A-Z]{2,8}\d{2,5}\b/g)) {
    addCandidate(match[0]!, 68);
  }
  for (const match of normalizedText.matchAll(/\b([A-Za-z][a-z]{3,}(?:tide|trutide|lin|morelin|orelin|tan|lon))(?:\b|,|\.)/g)) {
    addCandidate(match[1]!, 62);
  }
  for (const match of normalizedText.matchAll(/\b([A-Z][A-Za-z0-9-]{2,32})\s+(?:peptide|analog|analogue)\b/g)) {
    addCandidate(match[1]!, 58);
  }

  return [...candidates.values()].sort(
    (left, right) => right.discoveryConfidence - left.discoveryConfidence || left.name.localeCompare(right.name),
  );
};

const attachCandidateMetadata = (source: SourceInput): SourceInput => {
  const candidates = extractPeptideCandidates(`${source.title}. ${source.body}`).slice(0, 5);
  if (!candidates.length) return source;
  return {
    ...source,
    metadata: {
      ...(source.metadata ?? {}),
      sourceGroup: source.metadata?.["sourceGroup"] ?? "emerging_research",
      candidatePeptides: candidates,
    },
  };
};

export const pubMedSummariesToEmergingSources = (summary: PubMedSummaryResponse): SourceInput[] =>
  pubMedSummariesToSources(
    {
      name: "Peptide",
      slug: "peptide",
      aliases: ["peptides"],
      category: "emerging peptide search",
      commonClaimedUses: ["emerging peptide claim review"],
    },
    summary,
  ).map((source) =>
    attachCandidateMetadata({
      ...source,
      metadata: {
        ...(source.metadata ?? {}),
        peptideName: undefined,
        peptideSlug: undefined,
        sourceGroup: "emerging_research",
      },
    }),
  );

export const clinicalTrialsToSources = (
  peptide: PeptideEntity,
  response: ClinicalTrialsResponse,
): SourceInput[] =>
  (response.studies ?? []).flatMap((study) => {
    const protocol = study.protocolSection;
    const identification = protocol?.identificationModule;
    const status = protocol?.statusModule;
    const nctId = identification?.nctId;
    const title = identification?.briefTitle ?? identification?.officialTitle;

    if (!nctId || !title) {
      return [];
    }

    const interventions = protocol?.armsInterventionsModule?.interventions
      ?.map((intervention) => intervention.name)
      .filter(Boolean)
      .join(", ");

    const source: SourceInput = {
      title: normalizeWhitespace(title),
      url: `https://clinicaltrials.gov/study/${nctId}`,
      body: normalizeWhitespace(
        [
          title,
          protocol?.descriptionModule?.briefSummary,
          status?.overallStatus ? `Status: ${status.overallStatus}.` : null,
          interventions ? `Interventions: ${interventions}.` : null,
        ]
          .filter(Boolean)
          .join(" "),
      ),
      platform: "clinicaltrials",
      sourceType: "clinical_trial_registry",
      metadata: {
        peptideName: peptide.name,
        peptideSlug: peptide.slug,
        nctId,
        sourceGroup: "research",
        credibilityCategory: "clinical_registry",
      },
    };

    const publishedAt = status?.lastUpdatePostDateStruct?.date ?? status?.studyFirstPostDateStruct?.date;
    if (publishedAt) source.publishedAt = publishedAt;

    return [source];
  });

export const clinicalTrialsToEmergingSources = (response: ClinicalTrialsResponse): SourceInput[] =>
  (response.studies ?? []).flatMap((study) => {
    const protocol = study.protocolSection;
    const identification = protocol?.identificationModule;
    const status = protocol?.statusModule;
    const nctId = identification?.nctId;
    const title = identification?.briefTitle ?? identification?.officialTitle;

    if (!nctId || !title) {
      return [];
    }

    const interventions = protocol?.armsInterventionsModule?.interventions
      ?.map((intervention) => intervention.name)
      .filter(Boolean)
      .join(", ");
    const body = normalizeWhitespace(
      [
        title,
        protocol?.descriptionModule?.briefSummary,
        status?.overallStatus ? `Status: ${status.overallStatus}.` : null,
        interventions ? `Interventions: ${interventions}.` : null,
      ]
        .filter(Boolean)
        .join(" "),
    );
    const source = attachCandidateMetadata({
      title: normalizeWhitespace(title),
      url: `https://clinicaltrials.gov/study/${nctId}`,
      body,
      platform: "clinicaltrials",
      sourceType: "clinical_trial_registry",
      metadata: {
        nctId,
        sourceGroup: "emerging_research",
        credibilityCategory: "clinical_registry",
      },
    });

    const publishedAt = status?.lastUpdatePostDateStruct?.date ?? status?.studyFirstPostDateStruct?.date;
    if (publishedAt) source.publishedAt = publishedAt;

    return source.metadata?.["candidatePeptides"] ? [source] : [];
  });

export const discoverPeptideResearchSources = async ({
  peptides = MVP_PEPTIDES,
  maxPerPeptide = 5,
  includeEmergingPeptides = false,
  maxEmergingSources = 25,
  fetchImpl = fetch,
}: SourceDiscoveryOptions = {}): Promise<SourceInput[]> => {
  const sources: SourceInput[] = [];

  for (const peptide of peptides) {
    const pubmedSearch = await fetchJson<PubMedSearchResponse>(
      fetchImpl,
      pubMedSearchUrl(peptide, maxPerPeptide),
    );
    const pubmedIds = pubmedSearch.esearchresult?.idlist ?? [];
    if (pubmedIds.length > 0) {
      const summary = await fetchJson<PubMedSummaryResponse>(fetchImpl, pubMedSummaryUrl(pubmedIds));
      sources.push(...pubMedSummariesToSources(peptide, summary));
    }

    const clinicalTrials = await fetchJson<ClinicalTrialsResponse>(
      fetchImpl,
      clinicalTrialsSearchUrl(peptide, maxPerPeptide),
    );
    sources.push(...clinicalTrialsToSources(peptide, clinicalTrials));
  }

  if (includeEmergingPeptides) {
    const pubmedSearch = await fetchJson<PubMedSearchResponse>(
      fetchImpl,
      pubMedEmergingPeptideSearchUrl(maxEmergingSources),
    );
    const pubmedIds = pubmedSearch.esearchresult?.idlist ?? [];
    if (pubmedIds.length > 0) {
      const summary = await fetchJson<PubMedSummaryResponse>(fetchImpl, pubMedSummaryUrl(pubmedIds));
      sources.push(...pubMedSummariesToEmergingSources(summary));
    }

    const clinicalTrials = await fetchJson<ClinicalTrialsResponse>(
      fetchImpl,
      clinicalTrialsEmergingPeptideSearchUrl(maxEmergingSources),
    );
    sources.push(...clinicalTrialsToEmergingSources(clinicalTrials));
  }

  return dedupeByUrl(sources);
};
