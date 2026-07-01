import {buildSocialVideoCopy, type EvidenceItem, type ExtractedClaim, type GradeResult} from "@peptidecheck/core";
import {query} from "./db";

type Platform = "instagram" | "tiktok";

type SocialDraftRow = {
  id: string;
  platform: Platform;
  content_type: string;
  title: string | null;
  script: string | null;
  caption: string | null;
  status: string;
  claim_id: string | null;
  claim_slug: string | null;
  claim_text: string | null;
  claim_type: ExtractedClaim["claimType"] | null;
  outcome: string | null;
  population: string | null;
  risk_level: GradeResult["riskLevel"] | null;
  regulatory_risk: GradeResult["regulatoryRisk"] | null;
  risk_flags: string[] | null;
  confidence_score: number | null;
  reviewer_notes: string | null;
  peptide_name: string | null;
  peptide_slug: string | null;
  evidence_grade: string | null;
  verdict: string | null;
  asset_id: string | null;
  asset_public_url: string | null;
  asset_storage_url: string | null;
  asset_status: string | null;
};

type RenderResponse = {
  ok: boolean;
  publicUrl?: string;
  outputPath?: string;
  dryRun?: boolean;
  error?: string;
};

type MixpostMediaUpload = {
  id?: number | string;
  status?: string;
  download_id?: string;
  media?: {id?: number | string};
  data?: {media?: {id?: number | string}};
  error?: string;
};

type MixpostPostResponse = {
  id?: number | string;
  uuid?: string;
  status?: string;
  scheduled_at?: string | null;
  created_at?: string;
};

export type SocialPublisherOptions = {
  platforms?: Platform[];
  limit?: number;
  forceRender?: boolean;
  dryRun?: boolean;
  contentIds?: string[];
};

export type SocialPublisherResult = {
  ok: boolean;
  processed: number;
  created: number;
  skipped: Array<{contentId: string; platform: string; reason: string}>;
  failed: Array<{contentId: string; platform: string; error: string}>;
  posts: Array<{
    contentId: string;
    platform: string;
    mixpostPostId: string;
    draftUrl: string;
    mediaId: number | null;
  }>;
};

const DEFAULT_MIXPOST_WORKSPACE_ID = "132d4acd-c248-4519-9952-6bfe4395c7ce";
const DEFAULT_INSTAGRAM_ACCOUNT_ID = 9;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const sanitizeBrand = (value: string | null | undefined) =>
  String(value ?? "")
    .replace(/\bPeptideCheck\b/g, "Peptide Fact Checks")
    .replace(/\bPeptide Check\b/g, "Peptide Fact Checks")
    .replace(/peptidecheck\.com/gi, "peptidefactchecks.com")
    .trim();

const normalizeBaseUrl = (value: string) => {
  const trimmed = value.replace(/\/+$/, "");
  if (trimmed.endsWith("/mixpost/api")) return trimmed;
  if (trimmed.endsWith("/mixpost")) return `${trimmed}/api`;
  return `${trimmed}/mixpost/api`;
};

const mixpostConfig = () => {
  const rawBaseUrl =
    process.env.MIXPOST_API_BASE_URL ?? process.env.MIXPOST_API_URL ?? "https://mixpost.senna-automation.com/mixpost/api";
  const token = process.env.MIXPOST_API_TOKEN ?? process.env.MIXPOST_ACCESS_TOKEN ?? "";
  const workspaceId =
    process.env.MIXPOST_WORKSPACE_ID ?? process.env.MIXPOST_WORKSPACE_UUID ?? DEFAULT_MIXPOST_WORKSPACE_ID;

  return {
    baseUrl: normalizeBaseUrl(rawBaseUrl),
    appUrl: (process.env.MIXPOST_APP_URL ?? "https://mixpost.senna-automation.com").replace(/\/+$/, ""),
    token: token.trim(),
    workspaceId,
    accountIds: {
      instagram: Number(process.env.MIXPOST_INSTAGRAM_ACCOUNT_ID ?? DEFAULT_INSTAGRAM_ACCOUNT_ID),
      tiktok: Number(process.env.MIXPOST_TIKTOK_ACCOUNT_ID ?? 0),
    } satisfies Record<Platform, number>,
  };
};

const jsonRequest = async <T>(url: string, init: RequestInit): Promise<T> => {
  const response = await fetch(url, {
    ...init,
    headers: {
      accept: "application/json",
      ...(init.body ? {"content-type": "application/json"} : {}),
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${text.slice(0, 700)}`);
  }
  return payload as T;
};

const mixpostRequest = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const config = mixpostConfig();
  if (!config.token) {
    throw new Error("MIXPOST_API_TOKEN or MIXPOST_ACCESS_TOKEN is not configured.");
  }

  return jsonRequest<T>(`${config.baseUrl}/${config.workspaceId}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${config.token}`,
      ...(init.headers ?? {}),
    },
  });
};

const claimUrl = (claimSlug: string | null) => {
  if (!claimSlug) return null;
  const siteUrl = (process.env.PUBLIC_SITE_URL ?? "https://peptidefactchecks.com").replace(/\/+$/, "");
  return `${siteUrl}/claims/${claimSlug}`;
};

const latestRenderedAssetUsable = (row: SocialDraftRow) => {
  const publicUrl = row.asset_public_url;
  return (
    row.asset_status === "rendered" &&
    typeof publicUrl === "string" &&
    /^https?:\/\//.test(publicUrl) &&
    !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(publicUrl)
  );
};

export const fetchPendingSocialDrafts = async ({
  platforms = ["instagram"],
  limit = 1,
}: SocialPublisherOptions = {}) => {
  const normalizedPlatforms = platforms.filter((platform): platform is Platform =>
    ["instagram", "tiktok"].includes(platform),
  );
  const result = await query<SocialDraftRow>(
    `
      SELECT
        cd.id,
        cd.platform::text AS platform,
        cd.content_type::text AS content_type,
        cd.title,
        cd.script,
        cd.caption,
        cd.status::text AS status,
        cd.claim_id,
        c.slug AS claim_slug,
        c.claim_text,
        c.claim_type::text AS claim_type,
        c.outcome,
        c.population,
        c.risk_level::text AS risk_level,
        c.regulatory_risk::text AS regulatory_risk,
        c.risk_flags,
        c.confidence_score,
        c.reviewer_notes,
        p.name AS peptide_name,
        p.slug AS peptide_slug,
        c.evidence_grade::text AS evidence_grade,
        c.verdict::text AS verdict,
        ca.id AS asset_id,
        ca.public_url AS asset_public_url,
        ca.storage_url AS asset_storage_url,
        ca.status::text AS asset_status
      FROM content_drafts cd
      JOIN claims c ON c.id = cd.claim_id
      JOIN peptides p ON p.id = c.peptide_id
      LEFT JOIN LATERAL (
        SELECT id, public_url, storage_url, status
        FROM content_assets
        WHERE content_id = cd.id AND asset_type = 'video'
        ORDER BY created_at DESC
        LIMIT 1
      ) ca ON true
      WHERE
        cd.status = 'approved'
        AND cd.content_type = 'reel_script'
        AND cd.platform::text = ANY($1::text[])
        AND NOT EXISTS (
          SELECT 1
          FROM social_posts sp
          WHERE
            sp.content_id = cd.id
            AND sp.provider_status IN (
              'mixpost_draft_created',
              'mixpost_draft_created_without_media',
              'scheduled',
              'published'
            )
        )
      ORDER BY cd.updated_at ASC, cd.id ASC
      LIMIT $2
    `,
    [normalizedPlatforms, Math.max(1, Math.min(Number(limit) || 5, 25))],
  );

  return result.rows;
};

const getEvidenceForClaim = async (claimId: string): Promise<EvidenceItem[]> => {
  const result = await query<{
    title: string;
    url: string;
    source_type: EvidenceItem["sourceType"];
    publication_date: string | null;
    evidence_summary: string;
    relevance_score: number;
    quality_score: number;
    human_study: boolean;
    animal_study: boolean;
    in_vitro: boolean;
    regulatory_document: boolean;
  }>(
    `
      SELECT
        ei.title,
        ei.url,
        ei.source_type,
        ei.publication_date,
        ei.evidence_summary,
        ei.relevance_score,
        ei.quality_score,
        ei.human_study,
        ei.animal_study,
        ei.in_vitro,
        ei.regulatory_document
      FROM evidence_items ei
      JOIN claim_evidence ce ON ce.evidence_item_id = ei.id
      WHERE ce.claim_id = $1
      ORDER BY
        CASE WHEN ce.reviewer_status = 'approved' THEN 0 ELSE 1 END,
        ce.relevance_score DESC,
        ei.quality_score DESC
    `,
    [claimId],
  );

  return result.rows.map((item) => ({
    title: item.title,
    url: item.url,
    sourceType: item.source_type,
    ...(item.publication_date ? {publicationDate: item.publication_date} : {}),
    evidenceSummary: item.evidence_summary,
    relevanceScore: item.relevance_score,
    qualityScore: item.quality_score,
    humanStudy: item.human_study,
    animalStudy: item.animal_study,
    inVitro: item.in_vitro,
    regulatoryDocument: item.regulatory_document,
  }));
};

const renderVideoForContent = async (contentId: string) => {
  const workerUrl = process.env.VIDEO_WORKER_URL ?? "http://localhost:4100";
  const payload = await jsonRequest<RenderResponse>(`${workerUrl.replace(/\/+$/, "")}/render`, {
    method: "POST",
    body: JSON.stringify({contentId}),
  });

  if (!payload.ok) {
    throw new Error(payload.error ?? "Video worker returned an unsuccessful render response.");
  }

  await query(
    `
      INSERT INTO content_assets (content_id, asset_type, storage_url, public_url, mime_type, width, height, status, metadata)
      VALUES ($1, 'video', $2, $3, 'video/mp4', 1080, 1920, 'rendered', $4)
    `,
    [
      contentId,
      payload.outputPath ?? null,
      payload.publicUrl ?? null,
      JSON.stringify({...payload, socialPublisher: true}),
    ],
  );

  if (!payload.publicUrl) {
    throw new Error("Video worker did not return a publicUrl.");
  }

  return payload.publicUrl;
};

const uploadRemoteMedia = async (url: string, altText: string) => {
  let upload = await mixpostRequest<MixpostMediaUpload>("/media/remote/initiate", {
    method: "POST",
    body: JSON.stringify({url, alt_text: altText}),
  });

  if (upload.status === "pending" && upload.download_id) {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await sleep(2500);
      upload = await mixpostRequest<MixpostMediaUpload>(`/media/remote/${upload.download_id}/status`);
      if (upload.status === "completed" || upload.status === "failed") break;
    }
  }

  if (upload.status === "failed") {
    throw new Error(upload.error ?? "Mixpost remote media upload failed.");
  }

  const rawId = upload.media?.id ?? upload.data?.media?.id ?? upload.id;
  const mediaId = Number(rawId);
  if (!Number.isFinite(mediaId) || mediaId <= 0) {
    throw new Error(`Mixpost media upload did not return a media id. Response: ${JSON.stringify(upload).slice(0, 700)}`);
  }

  return {mediaId, upload};
};

const accountIdForPlatform = (platform: Platform) => {
  const accountId = mixpostConfig().accountIds[platform];
  return Number.isFinite(accountId) && accountId > 0 ? accountId : null;
};

const optionsForPlatform = (platform: Platform) => {
  if (platform === "instagram") return {instagram: {type: "reel"}};
  return {};
};

const generatedSocialCopyFor = async (draft: SocialDraftRow) => {
  if (
    !draft.claim_id ||
    !draft.claim_text ||
    !draft.claim_type ||
    !draft.peptide_name ||
    !draft.peptide_slug ||
    !draft.evidence_grade ||
    !draft.verdict ||
    !draft.risk_level ||
    !draft.regulatory_risk
  ) {
    return null;
  }

  const evidence = await getEvidenceForClaim(draft.claim_id);
  const claim: ExtractedClaim = {
    peptideName: draft.peptide_name,
    peptideSlug: draft.peptide_slug,
    claimText: draft.claim_text,
    claimType: draft.claim_type,
    outcome: draft.outcome ?? "the claimed outcome",
    population: draft.population ?? "humans",
    riskLevel: draft.risk_level,
    riskFlags: draft.risk_flags ?? [],
    confidenceScore: draft.confidence_score ?? 0,
    sourceType: "database",
  };
  const grade: GradeResult = {
    evidenceGrade: draft.evidence_grade as GradeResult["evidenceGrade"],
    verdict: draft.verdict as GradeResult["verdict"],
    confidenceScore: draft.confidence_score ?? 0,
    explanation: draft.reviewer_notes ?? "This claim needs cautious interpretation.",
    riskLevel: draft.risk_level,
    regulatoryRisk: draft.regulatory_risk,
  };

  return buildSocialVideoCopy(claim, grade, evidence);
};

const refreshDraftAudienceCopy = async (draft: SocialDraftRow) => {
  const copy = await generatedSocialCopyFor(draft);
  if (!copy) {
    draft.caption = sanitizeBrand(draft.caption);
    draft.script = sanitizeBrand(draft.script);
    return;
  }

  const nextCaption = sanitizeBrand(draft.platform === "tiktok" ? copy.tiktokCaption : copy.instagramCaption);
  const nextScript = sanitizeBrand(copy.reelScript);
  if (nextCaption !== (draft.caption ?? "") || nextScript !== (draft.script ?? "")) {
    await query("UPDATE content_drafts SET caption = $2, script = $3, updated_at = now() WHERE id = $1", [
      draft.id,
      nextCaption || null,
      nextScript || null,
    ]);
  }
  draft.caption = nextCaption;
  draft.script = nextScript;
};

const draftBodyFor = (draft: SocialDraftRow, mediaId: number | null) => {
  const body = sanitizeBrand(draft.caption || draft.script || draft.title || "");
  const url = claimUrl(draft.claim_slug);
  const content = [
    {
      body,
      url,
      media: mediaId ? [mediaId] : [],
    },
  ];
  const accountId = accountIdForPlatform(draft.platform);
  if (!accountId) {
    throw new Error(`No Mixpost account id configured for ${draft.platform}.`);
  }

  return {
    schedule: false,
    schedule_now: false,
    queue: false,
    accounts: [accountId],
    versions: [
      {
        account_id: 0,
        is_original: true,
        content,
        options: optionsForPlatform(draft.platform),
      },
      {
        account_id: accountId,
        is_original: false,
        content,
        options: optionsForPlatform(draft.platform),
      },
    ],
  };
};

const draftUrl = (postId: string) => {
  const config = mixpostConfig();
  return `${config.appUrl}/mixpost/${config.workspaceId}/posts/${postId}`;
};

const createMixpostPost = async (draft: SocialDraftRow, mediaId: number | null) => {
  const post = await mixpostRequest<MixpostPostResponse>("/posts", {
    method: "POST",
    body: JSON.stringify(draftBodyFor(draft, mediaId)),
  });
  const postId = String(post.uuid ?? post.id ?? "");
  if (!postId) {
    throw new Error(`Mixpost post response did not include an id or uuid. Response: ${JSON.stringify(post).slice(0, 700)}`);
  }
  return {post, postId};
};

export const publishSingleSocialDraftToMixpost = async (
  contentId: string,
  {forceRender = false, dryRun = false}: Pick<SocialPublisherOptions, "forceRender" | "dryRun"> = {},
) => {
  const result = await query<SocialDraftRow>(
    `
      SELECT
        cd.id,
        cd.platform::text AS platform,
        cd.content_type::text AS content_type,
        cd.title,
        cd.script,
        cd.caption,
        cd.status::text AS status,
        cd.claim_id,
        c.slug AS claim_slug,
        c.claim_text,
        c.claim_type::text AS claim_type,
        c.outcome,
        c.population,
        c.risk_level::text AS risk_level,
        c.regulatory_risk::text AS regulatory_risk,
        c.risk_flags,
        c.confidence_score,
        c.reviewer_notes,
        p.name AS peptide_name,
        p.slug AS peptide_slug,
        c.evidence_grade::text AS evidence_grade,
        c.verdict::text AS verdict,
        ca.id AS asset_id,
        ca.public_url AS asset_public_url,
        ca.storage_url AS asset_storage_url,
        ca.status::text AS asset_status
      FROM content_drafts cd
      JOIN claims c ON c.id = cd.claim_id
      JOIN peptides p ON p.id = c.peptide_id
      LEFT JOIN LATERAL (
        SELECT id, public_url, storage_url, status
        FROM content_assets
        WHERE content_id = cd.id AND asset_type = 'video'
        ORDER BY created_at DESC
        LIMIT 1
      ) ca ON true
      WHERE cd.id = $1
      LIMIT 1
    `,
    [contentId],
  );

  const draft = result.rows[0];
  if (!draft) throw new Error(`Content draft not found: ${contentId}`);
  if (!["instagram", "tiktok"].includes(draft.platform)) {
    throw new Error(`Content draft ${contentId} is for ${draft.platform}, not a supported social platform.`);
  }
  if (draft.status !== "approved") {
    throw new Error(`Content draft ${contentId} must be approved before Mixpost draft creation.`);
  }

  await refreshDraftAudienceCopy(draft);

  const accountId = accountIdForPlatform(draft.platform);
  if (!accountId) {
    return {
      status: "skipped" as const,
      reason: `No Mixpost account id configured for ${draft.platform}.`,
      draft,
    };
  }

  let mediaId: number | null = null;
  let mediaUrl = latestRenderedAssetUsable(draft) ? draft.asset_public_url! : null;

  if (!mediaUrl || forceRender) {
    mediaUrl = await renderVideoForContent(draft.id);
  }

  if (dryRun) {
    return {
      status: "dry_run" as const,
      draft,
      mediaUrl,
      mixpostBody: draftBodyFor(draft, null),
    };
  }

  const uploaded = await uploadRemoteMedia(mediaUrl, draft.title ?? `${draft.peptide_name ?? "Peptide"} evidence card`);
  mediaId = uploaded.mediaId;
  const {post, postId} = await createMixpostPost(draft, mediaId);
  const url = draftUrl(postId);

  const social = await query<{id: string}>(
    `
      INSERT INTO social_posts (content_id, platform, mixpost_post_id, provider_status, published_url, metrics)
      VALUES ($1, $2::platform_target, $3, 'mixpost_draft_created', $4, $5)
      RETURNING id
    `,
    [
      draft.id,
      draft.platform,
      postId,
      url,
      JSON.stringify({
        mixpostWorkspaceId: mixpostConfig().workspaceId,
        mixpostAccountId: accountId,
        mediaId,
        mediaUrl,
        post,
      }),
    ],
  );

  return {
    status: "created" as const,
    draft,
    post,
    postId,
    draftUrl: url,
    mediaId,
    socialPostId: social.rows[0]!.id,
  };
};

export const runSocialDraftPublisher = async (
  options: SocialPublisherOptions = {},
): Promise<SocialPublisherResult> => {
  const requestedContentIds = [...new Set(options.contentIds ?? [])];
  const drafts = requestedContentIds.length > 0 ? [] : await fetchPendingSocialDrafts(options);
  const result: SocialPublisherResult = {
    ok: true,
    processed: 0,
    created: 0,
    skipped: [],
    failed: [],
    posts: [],
  };

  if (requestedContentIds.length > 0) {
    const allowedPlatforms = new Set(options.platforms ?? ["instagram"]);
    const rows = await query<{id: string; platform: Platform}>(
      `
        SELECT id, platform::text AS platform
        FROM content_drafts
        WHERE id = ANY($1::uuid[])
      `,
      [requestedContentIds],
    );
    const platformByContentId = new Map(rows.rows.map((row) => [row.id, row.platform]));

    for (const contentId of requestedContentIds) {
      const platform = platformByContentId.get(contentId);
      if (!platform) {
        result.processed += 1;
        result.failed.push({contentId, platform: "unknown", error: `Content draft not found: ${contentId}`});
        continue;
      }
      if (!allowedPlatforms.has(platform)) {
        result.processed += 1;
        result.skipped.push({contentId, platform, reason: `Platform ${platform} was not requested.`});
        continue;
      }

      result.processed += 1;
      try {
        const published = await publishSingleSocialDraftToMixpost(contentId, options);
        if (published.status === "created") {
          result.created += 1;
          result.posts.push({
            contentId,
            platform,
            mixpostPostId: published.postId,
            draftUrl: published.draftUrl,
            mediaId: published.mediaId,
          });
        } else {
          result.skipped.push({
            contentId,
            platform,
            reason: published.reason ?? published.status,
          });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        result.failed.push({contentId, platform, error: message});
        await query(
          `
            INSERT INTO social_posts (content_id, platform, provider_status, metrics)
            VALUES ($1, $2::platform_target, 'mixpost_draft_failed', $3)
          `,
          [contentId, platform, JSON.stringify({error: message, failedAt: new Date().toISOString(), targeted: true})],
        ).catch(() => undefined);
      }
    }

    result.ok = result.failed.length === 0;
    return result;
  }

  for (const draft of drafts) {
    result.processed += 1;
    try {
      const published = await publishSingleSocialDraftToMixpost(draft.id, options);
      if (published.status === "created") {
        result.created += 1;
        result.posts.push({
          contentId: draft.id,
          platform: draft.platform,
          mixpostPostId: published.postId,
          draftUrl: published.draftUrl,
          mediaId: published.mediaId,
        });
      } else {
        result.skipped.push({
          contentId: draft.id,
          platform: draft.platform,
          reason: published.reason ?? published.status,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result.failed.push({contentId: draft.id, platform: draft.platform, error: message});
      await query(
        `
          INSERT INTO social_posts (content_id, platform, provider_status, metrics)
          VALUES ($1, $2::platform_target, 'mixpost_draft_failed', $3)
        `,
        [draft.id, draft.platform, JSON.stringify({error: message, failedAt: new Date().toISOString()})],
      ).catch(() => undefined);
    }
  }

  result.ok = result.failed.length === 0;
  return result;
};
