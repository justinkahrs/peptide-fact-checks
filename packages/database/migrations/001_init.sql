CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS vector;

DO $$ BEGIN CREATE TYPE evidence_grade AS ENUM ('A', 'B', 'C', 'D', 'F', 'R'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE verdict_label AS ENUM ('supported', 'promising_but_unproven', 'limited_evidence', 'mostly_animal_evidence', 'anecdotal_only', 'overhyped', 'unsupported', 'misleading', 'risky', 'regulatory_concern', 'unknown'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE claim_type AS ENUM ('efficacy', 'safety', 'side_effect', 'legality', 'vendor_quality', 'mechanism', 'dosage', 'route', 'comparison', 'regulatory_status', 'cost_value', 'popularity_trend'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE risk_level AS ENUM ('low', 'medium', 'high', 'critical'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE publication_status AS ENUM ('draft', 'review', 'approved', 'published', 'archived', 'needs_update'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE review_status AS ENUM ('new_source', 'claim_extracted', 'evidence_retrieved', 'draft_generated', 'needs_source_check', 'medical_claim_risk', 'legal_regulatory_risk', 'affiliate_conflict_check', 'ready_for_approval', 'approved', 'rejected', 'published', 'needs_update'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE source_status AS ENUM ('new_source', 'useful', 'irrelevant', 'duplicate', 'risky', 'blocked'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE source_credibility AS ENUM ('official_regulatory', 'peer_reviewed', 'clinical_registry', 'reputable_news', 'vendor', 'social_anecdote', 'unknown'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE evidence_source_type AS ENUM ('randomized_human_trial', 'non_randomized_human_study', 'case_report', 'animal_study', 'in_vitro_study', 'mechanistic_paper', 'review_article', 'regulatory_document', 'warning_letter', 'clinical_trial_registry', 'news_report', 'vendor_claim', 'anecdote', 'search_log'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE platform_target AS ENUM ('website', 'instagram', 'tiktok', 'youtube_shorts', 'x', 'newsletter', 'mixpost'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE content_type AS ENUM ('claim_page', 'peptide_page', 'vendor_page', 'comparison_page', 'seo_article', 'reel_script', 'caption', 'newsletter_brief', 'video_asset', 'mixpost_draft'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE content_status AS ENUM ('draft', 'needs_review', 'approved', 'rejected', 'rendering', 'rendered', 'scheduled', 'published', 'failed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE vendor_risk_label AS ENUM ('low_claim_risk', 'medium_claim_risk', 'high_claim_risk', 'unverified', 'avoid_until_reviewed', 'sponsored_profile', 'affiliate_relationship_present', 'no_affiliate_relationship'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE compliance_status AS ENUM ('pending', 'approved', 'rejected', 'disabled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE alert_status AS ENUM ('open', 'in_progress', 'resolved', 'dismissed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE workflow_status AS ENUM ('running', 'success', 'partial_failure', 'failed', 'skipped'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS peptides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  aliases text[] NOT NULL DEFAULT '{}',
  category text,
  common_claims text[] NOT NULL DEFAULT '{}',
  regulatory_notes text,
  safety_notes text,
  evidence_summary text,
  slug text NOT NULL UNIQUE,
  status publication_status NOT NULL DEFAULT 'draft',
  last_reviewed date,
  editorial_notes text,
  embedding vector(1536),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS source_feeds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  feed_type text NOT NULL,
  url text,
  platform text,
  enabled boolean NOT NULL DEFAULT true,
  credibility_category source_credibility NOT NULL DEFAULT 'unknown',
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS source_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_type text NOT NULL CHECK (match_type IN ('url', 'domain', 'author', 'keyword')),
  match_value text NOT NULL UNIQUE,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feed_id uuid REFERENCES source_feeds(id) ON DELETE SET NULL,
  source_type text NOT NULL,
  platform text,
  title text,
  url text,
  canonical_url text,
  author text,
  body text,
  published_at timestamptz,
  retrieved_at timestamptz NOT NULL DEFAULT now(),
  content_hash text,
  virality_score int NOT NULL DEFAULT 0 CHECK (virality_score >= 0),
  credibility_category source_credibility NOT NULL DEFAULT 'unknown',
  status source_status NOT NULL DEFAULT 'new_source',
  metadata jsonb NOT NULL DEFAULT '{}',
  embedding vector(1536),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS sources_canonical_url_unique ON sources (canonical_url);
CREATE UNIQUE INDEX IF NOT EXISTS sources_content_hash_unique ON sources (content_hash);
CREATE INDEX IF NOT EXISTS sources_title_trgm_idx ON sources USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS sources_status_idx ON sources (status, retrieved_at DESC);

CREATE TABLE IF NOT EXISTS claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  peptide_id uuid NOT NULL REFERENCES peptides(id) ON DELETE RESTRICT,
  primary_source_id uuid REFERENCES sources(id) ON DELETE SET NULL,
  claim_text text NOT NULL,
  slug text NOT NULL UNIQUE,
  claim_type claim_type NOT NULL,
  outcome text,
  population text,
  evidence_grade evidence_grade,
  verdict verdict_label,
  confidence_score int CHECK (confidence_score BETWEEN 0 AND 100),
  risk_level risk_level NOT NULL DEFAULT 'medium',
  regulatory_risk risk_level NOT NULL DEFAULT 'medium',
  risk_flags text[] NOT NULL DEFAULT '{}',
  status review_status NOT NULL DEFAULT 'claim_extracted',
  publication_status publication_status NOT NULL DEFAULT 'draft',
  reviewer_notes text,
  approved_by text,
  approved_at timestamptz,
  published_at timestamptz,
  last_reviewed date,
  embedding vector(1536),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT public_claim_requires_review CHECK (
    publication_status <> 'published'
    OR (
      evidence_grade IS NOT NULL
      AND verdict IS NOT NULL
      AND approved_by IS NOT NULL
      AND approved_at IS NOT NULL
      AND last_reviewed IS NOT NULL
      AND status IN ('approved', 'published')
    )
  ),
  CONSTRAINT high_risk_claim_requires_approval CHECK (
    publication_status <> 'published'
    OR risk_level NOT IN ('high', 'critical')
    OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS claims_slug_idx ON claims (slug);
CREATE INDEX IF NOT EXISTS claims_peptide_status_idx ON claims (peptide_id, publication_status);
CREATE INDEX IF NOT EXISTS claims_review_status_idx ON claims (status, risk_level, updated_at DESC);
CREATE INDEX IF NOT EXISTS claims_text_trgm_idx ON claims USING gin (claim_text gin_trgm_ops);

CREATE TABLE IF NOT EXISTS claim_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  relationship text NOT NULL DEFAULT 'mentioned_in',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (claim_id, source_id)
);

CREATE TABLE IF NOT EXISTS evidence_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  authors text[] NOT NULL DEFAULT '{}',
  source_type evidence_source_type NOT NULL,
  publication_date date,
  url text NOT NULL,
  abstract text,
  evidence_summary text NOT NULL,
  relevance_score int NOT NULL DEFAULT 0 CHECK (relevance_score BETWEEN 0 AND 100),
  quality_score int NOT NULL DEFAULT 0 CHECK (quality_score BETWEEN 0 AND 100),
  human_study boolean NOT NULL DEFAULT false,
  animal_study boolean NOT NULL DEFAULT false,
  in_vitro boolean NOT NULL DEFAULT false,
  regulatory_document boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}',
  embedding vector(1536),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS evidence_items_url_unique ON evidence_items (url);
CREATE INDEX IF NOT EXISTS evidence_items_type_idx ON evidence_items (source_type, publication_date DESC);

CREATE TABLE IF NOT EXISTS claim_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  evidence_item_id uuid NOT NULL REFERENCES evidence_items(id) ON DELETE CASCADE,
  relevance_score int NOT NULL DEFAULT 0 CHECK (relevance_score BETWEEN 0 AND 100),
  reviewer_status compliance_status NOT NULL DEFAULT 'pending',
  reviewer_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (claim_id, evidence_item_id)
);

CREATE TABLE IF NOT EXISTS grade_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  old_grade evidence_grade,
  new_grade evidence_grade,
  old_verdict verdict_label,
  new_verdict verdict_label,
  reason text NOT NULL,
  changed_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  website text,
  affiliate_url text,
  affiliate_status text NOT NULL DEFAULT 'none',
  sponsor_status text NOT NULL DEFAULT 'none',
  product_categories text[] NOT NULL DEFAULT '{}',
  coa_available boolean,
  third_party_testing boolean,
  testing_lab_name text,
  batch_testing boolean,
  heavy_metal_testing boolean,
  purity_testing boolean,
  sterility_testing boolean,
  public_claim_risk risk_level NOT NULL DEFAULT 'medium',
  regulatory_risk risk_level NOT NULL DEFAULT 'medium',
  risk_label vendor_risk_label NOT NULL DEFAULT 'unverified',
  shipping_regions text[] NOT NULL DEFAULT '{}',
  refund_policy text,
  contact_transparency text,
  editorial_score int CHECK (editorial_score BETWEEN 0 AND 100),
  commission_rate numeric(5,2),
  disabled boolean NOT NULL DEFAULT false,
  status publication_status NOT NULL DEFAULT 'draft',
  last_reviewed date,
  reviewer_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS vendors_public_idx ON vendors (status, disabled, public_claim_risk, editorial_score DESC);

CREATE TABLE IF NOT EXISTS vendor_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  snapshot jsonb NOT NULL,
  changed_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS content_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid REFERENCES claims(id) ON DELETE SET NULL,
  vendor_id uuid REFERENCES vendors(id) ON DELETE SET NULL,
  platform platform_target NOT NULL,
  content_type content_type NOT NULL,
  title text,
  script text,
  caption text,
  description text,
  article_body text,
  disclosure_required boolean NOT NULL DEFAULT false,
  disclosure_text text,
  status content_status NOT NULL DEFAULT 'draft',
  scheduled_at timestamptz,
  published_at timestamptz,
  published_url text,
  reviewer_notes text,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT content_disclosure_gate CHECK (
    status NOT IN ('approved', 'scheduled', 'published')
    OR disclosure_required = false
    OR length(coalesce(disclosure_text, '')) > 0
  )
);

CREATE INDEX IF NOT EXISTS content_drafts_queue_idx ON content_drafts (status, platform, scheduled_at);

CREATE TABLE IF NOT EXISTS content_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id uuid REFERENCES content_drafts(id) ON DELETE CASCADE,
  asset_type text NOT NULL CHECK (asset_type IN ('video', 'thumbnail', 'image', 'audio', 'transcript')),
  storage_url text,
  public_url text,
  mime_type text,
  width int,
  height int,
  duration_seconds numeric(8,2),
  status content_status NOT NULL DEFAULT 'draft',
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS social_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id uuid NOT NULL REFERENCES content_drafts(id) ON DELETE CASCADE,
  platform platform_target NOT NULL,
  mixpost_post_id text,
  provider_status text NOT NULL DEFAULT 'draft',
  scheduled_at timestamptz,
  published_at timestamptz,
  published_url text,
  metrics jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS affiliate_placements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  content_id uuid REFERENCES content_drafts(id) ON DELETE SET NULL,
  claim_id uuid REFERENCES claims(id) ON DELETE SET NULL,
  page_url text,
  destination_url text NOT NULL,
  campaign text,
  placement_location text NOT NULL,
  disclosure_required boolean NOT NULL DEFAULT true,
  disclosure_text text,
  compliance_status compliance_status NOT NULL DEFAULT 'pending',
  status publication_status NOT NULL DEFAULT 'draft',
  last_reviewed date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT affiliate_disclosure_gate CHECK (
    status NOT IN ('approved', 'published')
    OR (
      compliance_status = 'approved'
      AND (
        disclosure_required = false
        OR length(coalesce(disclosure_text, '')) > 0
      )
    )
  )
);

CREATE INDEX IF NOT EXISTS affiliate_placements_public_idx ON affiliate_placements (status, compliance_status, vendor_id);

CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  placement_id uuid REFERENCES affiliate_placements(id) ON DELETE SET NULL,
  vendor_id uuid REFERENCES vendors(id) ON DELETE SET NULL,
  content_id uuid REFERENCES content_drafts(id) ON DELETE SET NULL,
  claim_id uuid REFERENCES claims(id) ON DELETE SET NULL,
  page_url text,
  destination_url text NOT NULL,
  campaign text,
  referrer text,
  user_agent text,
  ip_hash text,
  clicked_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS affiliate_clicks_clicked_idx ON affiliate_clicks (clicked_at DESC, vendor_id);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed', 'bounced')),
  source text,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL,
  entity_id uuid,
  alert_type text NOT NULL,
  severity risk_level NOT NULL DEFAULT 'medium',
  status alert_status NOT NULL DEFAULT 'open',
  summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workflow_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_name text NOT NULL,
  n8n_execution_id text,
  status workflow_status NOT NULL DEFAULT 'running',
  records_processed int NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  error_message text,
  metadata jsonb NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS workflow_runs_name_started_idx ON workflow_runs (workflow_name, started_at DESC);

DROP TRIGGER IF EXISTS set_peptides_updated_at ON peptides;
CREATE TRIGGER set_peptides_updated_at BEFORE UPDATE ON peptides FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_source_feeds_updated_at ON source_feeds;
CREATE TRIGGER set_source_feeds_updated_at BEFORE UPDATE ON source_feeds FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_sources_updated_at ON sources;
CREATE TRIGGER set_sources_updated_at BEFORE UPDATE ON sources FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_claims_updated_at ON claims;
CREATE TRIGGER set_claims_updated_at BEFORE UPDATE ON claims FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_evidence_items_updated_at ON evidence_items;
CREATE TRIGGER set_evidence_items_updated_at BEFORE UPDATE ON evidence_items FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_vendors_updated_at ON vendors;
CREATE TRIGGER set_vendors_updated_at BEFORE UPDATE ON vendors FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_content_drafts_updated_at ON content_drafts;
CREATE TRIGGER set_content_drafts_updated_at BEFORE UPDATE ON content_drafts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_content_assets_updated_at ON content_assets;
CREATE TRIGGER set_content_assets_updated_at BEFORE UPDATE ON content_assets FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_social_posts_updated_at ON social_posts;
CREATE TRIGGER set_social_posts_updated_at BEFORE UPDATE ON social_posts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_affiliate_placements_updated_at ON affiliate_placements;
CREATE TRIGGER set_affiliate_placements_updated_at BEFORE UPDATE ON affiliate_placements FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_newsletter_subscribers_updated_at ON newsletter_subscribers;
CREATE TRIGGER set_newsletter_subscribers_updated_at BEFORE UPDATE ON newsletter_subscribers FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS set_alerts_updated_at ON alerts;
CREATE TRIGGER set_alerts_updated_at BEFORE UPDATE ON alerts FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE VIEW review_queue AS
SELECT
  c.id,
  c.slug,
  p.name AS peptide_name,
  c.claim_text,
  c.claim_type,
  c.evidence_grade,
  c.verdict,
  c.risk_level,
  c.regulatory_risk,
  c.risk_flags,
  c.status,
  c.publication_status,
  c.confidence_score,
  c.updated_at,
  c.reviewer_notes,
  count(ce.evidence_item_id) AS evidence_count
FROM claims c
JOIN peptides p ON p.id = c.peptide_id
LEFT JOIN claim_evidence ce ON ce.claim_id = c.id
WHERE c.status NOT IN ('rejected', 'published')
GROUP BY c.id, p.name
ORDER BY
  CASE c.risk_level WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
  c.updated_at DESC;

CREATE OR REPLACE VIEW public_claim_pages AS
SELECT
  c.id,
  c.slug,
  p.name AS peptide_name,
  p.slug AS peptide_slug,
  c.claim_text,
  c.claim_type,
  c.outcome,
  c.population,
  c.evidence_grade,
  c.verdict,
  c.confidence_score,
  c.risk_level,
  c.regulatory_risk,
  c.last_reviewed,
  c.published_at,
  c.reviewer_notes,
  COALESCE(
    jsonb_agg(
      DISTINCT jsonb_build_object(
        'title', ei.title,
        'url', ei.url,
        'source_type', ei.source_type,
        'publication_date', ei.publication_date,
        'summary', ei.evidence_summary,
        'quality_score', ei.quality_score
      )
    ) FILTER (WHERE ei.id IS NOT NULL),
    '[]'::jsonb
  ) AS evidence
FROM claims c
JOIN peptides p ON p.id = c.peptide_id
LEFT JOIN claim_evidence ce ON ce.claim_id = c.id
LEFT JOIN evidence_items ei ON ei.id = ce.evidence_item_id
WHERE c.publication_status = 'published'
GROUP BY c.id, p.id;

CREATE OR REPLACE VIEW public_peptide_pages AS
SELECT
  p.*,
  count(c.id) FILTER (WHERE c.publication_status = 'published') AS published_claim_count,
  max(c.last_reviewed) FILTER (WHERE c.publication_status = 'published') AS most_recent_claim_reviewed_at
FROM peptides p
LEFT JOIN claims c ON c.peptide_id = p.id
WHERE p.status IN ('approved', 'published')
GROUP BY p.id;

CREATE OR REPLACE VIEW public_vendor_pages AS
SELECT *
FROM vendors
WHERE status = 'published';

CREATE OR REPLACE VIEW public_recommendable_vendors AS
SELECT *
FROM vendors
WHERE
  status = 'published'
  AND disabled = false
  AND public_claim_risk NOT IN ('high', 'critical')
  AND regulatory_risk NOT IN ('high', 'critical')
  AND risk_label <> 'avoid_until_reviewed';

CREATE OR REPLACE VIEW content_ready_for_render AS
SELECT
  cd.id,
  cd.claim_id,
  c.slug AS claim_slug,
  p.name AS peptide_name,
  cd.title,
  cd.script,
  cd.caption,
  c.evidence_grade,
  c.verdict
FROM content_drafts cd
JOIN claims c ON c.id = cd.claim_id
JOIN peptides p ON p.id = c.peptide_id
WHERE cd.content_type = 'reel_script' AND cd.status = 'approved';

CREATE OR REPLACE VIEW affiliate_revenue_report AS
SELECT
  v.id AS vendor_id,
  v.name AS vendor_name,
  ap.campaign,
  date_trunc('day', ac.clicked_at) AS day,
  count(ac.id) AS clicks
FROM vendors v
JOIN affiliate_placements ap ON ap.vendor_id = v.id
LEFT JOIN affiliate_clicks ac ON ac.placement_id = ap.id
GROUP BY v.id, v.name, ap.campaign, date_trunc('day', ac.clicked_at);
