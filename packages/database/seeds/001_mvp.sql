INSERT INTO peptides (name, aliases, category, common_claims, regulatory_notes, safety_notes, evidence_summary, slug, status, last_reviewed, editorial_notes)
VALUES
  ('BPC-157', ARRAY['BPC 157', 'Body Protection Compound 157'], 'research peptide', ARRAY['injury recovery', 'gut health', 'tendon healing'], 'Regulatory review required before publishing consumer-facing claims.', 'Avoid dosing, injection, and treatment language.', 'Evidence review pending for MVP claims.', 'bpc-157', 'approved', NULL, 'MVP peptide'),
  ('TB-500', ARRAY['TB500', 'Thymosin beta-4 fragment'], 'research peptide', ARRAY['recovery', 'soft tissue repair'], 'Regulatory review required before publishing consumer-facing claims.', 'Avoid route and self-administration language.', 'Evidence review pending for MVP claims.', 'tb-500', 'approved', NULL, 'MVP peptide'),
  ('GHK-Cu', ARRAY['GHK Cu', 'Copper peptide'], 'cosmetic peptide', ARRAY['skin appearance', 'hair appearance'], 'Cosmetic and drug-claim boundaries require review.', 'Avoid disease treatment claims.', 'Evidence review pending for MVP claims.', 'ghk-cu', 'approved', NULL, 'MVP peptide'),
  ('MOTS-c', ARRAY['MOTSc', 'MOTS c'], 'mitochondrial peptide', ARRAY['metabolic health', 'exercise performance'], 'Regulatory review required before publishing consumer-facing claims.', 'Avoid weight-loss or disease language.', 'Evidence review pending for MVP claims.', 'mots-c', 'approved', NULL, 'MVP peptide'),
  ('Semax', ARRAY['NA Semax', 'N-Acetyl Semax'], 'nootropic peptide', ARRAY['focus', 'cognition'], 'Regulatory review required before publishing consumer-facing claims.', 'Avoid psychiatric treatment claims.', 'Evidence review pending for MVP claims.', 'semax', 'approved', NULL, 'MVP peptide'),
  ('Epitalon', ARRAY['Epithalon', 'Epithalamin'], 'longevity peptide', ARRAY['aging', 'sleep'], 'Regulatory review required before publishing consumer-facing claims.', 'Avoid anti-aging certainty language.', 'Evidence review pending for MVP claims.', 'epitalon', 'approved', NULL, 'MVP peptide'),
  ('Ipamorelin', ARRAY['IPA'], 'growth hormone secretagogue', ARRAY['body composition', 'recovery'], 'Regulatory review required before publishing consumer-facing claims.', 'Avoid hormone optimization claims without review.', 'Evidence review pending for MVP claims.', 'ipamorelin', 'approved', NULL, 'MVP peptide'),
  ('Sermorelin', ARRAY['GRF 1-29', 'GHRH 1-29'], 'growth hormone releasing hormone analog', ARRAY['growth hormone stimulation'], 'Prescription and compounding context requires review.', 'Avoid self-administration guidance.', 'Evidence review pending for MVP claims.', 'sermorelin', 'approved', NULL, 'MVP peptide'),
  ('Tesamorelin', ARRAY['Egrifta', 'Egrifta SV', 'Egrifta WR'], 'FDA-approved prescription peptide analog', ARRAY['HIV-associated lipodystrophy'], 'FDA labeling supports a narrow approved indication; broader claims still require review.', 'Prescription-only context; avoid weight-loss generalization.', 'Supported only within labeled context.', 'tesamorelin', 'published', CURRENT_DATE, 'Internal alpha public sample'),
  ('Melanotan II', ARRAY['MT-II', 'Melanotan 2'], 'melanocortin peptide', ARRAY['tanning', 'sexual function'], 'Regulatory review required before publishing consumer-facing claims.', 'Avoid safety certainty and route language.', 'Evidence review pending for MVP claims.', 'melanotan-ii', 'approved', NULL, 'MVP peptide')
ON CONFLICT (slug) DO UPDATE SET
  aliases = EXCLUDED.aliases,
  category = EXCLUDED.category,
  common_claims = EXCLUDED.common_claims,
  regulatory_notes = EXCLUDED.regulatory_notes,
  safety_notes = EXCLUDED.safety_notes,
  evidence_summary = EXCLUDED.evidence_summary,
  status = EXCLUDED.status,
  last_reviewed = EXCLUDED.last_reviewed,
  editorial_notes = EXCLUDED.editorial_notes;

INSERT INTO sources (source_type, platform, title, url, canonical_url, author, body, content_hash, virality_score, credibility_category, status, metadata)
VALUES (
  'manual_submission',
  'manual',
  'Tesamorelin FDA-labeled context seed',
  'https://peptidefactchecks.com/manual/tesamorelin-demo',
  'https://peptidefactchecks.com/manual/tesamorelin-demo',
  'PeptideCheck seed',
  'A reader asked whether Egrifta WR, also known as tesamorelin, is FDA approved for reducing excess abdominal fat in adults with HIV-associated lipodystrophy.',
  encode(digest('tesamorelin-demo', 'sha256'), 'hex'),
  25,
  'official_regulatory',
  'useful',
  '{"dry_run": true}'::jsonb
)
ON CONFLICT (content_hash) DO UPDATE SET
  body = EXCLUDED.body,
  canonical_url = EXCLUDED.canonical_url,
  status = EXCLUDED.status,
  metadata = EXCLUDED.metadata;

WITH seed_claim AS (
  INSERT INTO claims (
    peptide_id,
    primary_source_id,
    claim_text,
    slug,
    claim_type,
    outcome,
    population,
    evidence_grade,
    verdict,
    confidence_score,
    risk_level,
    regulatory_risk,
    risk_flags,
    status,
    publication_status,
    reviewer_notes,
    approved_by,
    approved_at,
    published_at,
    last_reviewed
  )
  SELECT
    p.id,
    s.id,
    'Tesamorelin reduces excess abdominal fat in adults with HIV-associated lipodystrophy.',
    'tesamorelin-hiv-lipodystrophy-abdominal-fat',
    'efficacy',
    'abdominal fat reduction in HIV-associated lipodystrophy',
    'adults with HIV-associated lipodystrophy',
    'A',
    'supported',
    92,
    'medium',
    'medium',
    ARRAY['regulatory_claim'],
    'published',
    'published',
    'Approved only within the narrow FDA-labeled context. Do not generalize to ordinary weight loss.',
    'seed-reviewer',
    now(),
    now(),
    CURRENT_DATE
  FROM peptides p
  JOIN sources s ON s.canonical_url = 'https://peptidefactchecks.com/manual/tesamorelin-demo'
  WHERE p.slug = 'tesamorelin'
  ON CONFLICT (slug) DO UPDATE SET
    evidence_grade = EXCLUDED.evidence_grade,
    verdict = EXCLUDED.verdict,
    publication_status = EXCLUDED.publication_status,
    status = EXCLUDED.status,
    reviewer_notes = EXCLUDED.reviewer_notes,
    last_reviewed = EXCLUDED.last_reviewed
  RETURNING id, primary_source_id
)
INSERT INTO claim_sources (claim_id, source_id, relationship)
SELECT id, primary_source_id, 'seed_source'
FROM seed_claim
ON CONFLICT DO NOTHING;

INSERT INTO evidence_items (
  title,
  authors,
  source_type,
  publication_date,
  url,
  abstract,
  evidence_summary,
  relevance_score,
  quality_score,
  human_study,
  animal_study,
  in_vitro,
  regulatory_document,
  metadata
)
VALUES (
  'EGRIFTA WR prescribing information',
  ARRAY['U.S. Food and Drug Administration'],
  'regulatory_document',
  '2025-01-01',
  'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/022505s020lbl.pdf',
  'FDA prescribing information for EGRIFTA WR.',
  'FDA labeling states that EGRIFTA WR is indicated for reducing excess abdominal fat in HIV-infected adults with lipodystrophy and is not indicated for weight loss management.',
  98,
  95,
  true,
  false,
  false,
  true,
  '{"seed": true}'::jsonb
)
ON CONFLICT (url) DO UPDATE SET
  evidence_summary = EXCLUDED.evidence_summary,
  relevance_score = EXCLUDED.relevance_score,
  quality_score = EXCLUDED.quality_score;

INSERT INTO claim_evidence (claim_id, evidence_item_id, relevance_score, reviewer_status, reviewer_notes)
SELECT c.id, e.id, 98, 'approved', 'Source supports only the labeled context.'
FROM claims c
JOIN evidence_items e ON e.url = 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/022505s020lbl.pdf'
WHERE c.slug = 'tesamorelin-hiv-lipodystrophy-abdominal-fat'
ON CONFLICT DO NOTHING;

INSERT INTO grade_history (claim_id, old_grade, new_grade, old_verdict, new_verdict, reason, changed_by)
SELECT id, NULL, 'A', NULL, 'supported', 'Seeded internal alpha claim from FDA labeling.', 'seed-reviewer'
FROM claims
WHERE slug = 'tesamorelin-hiv-lipodystrophy-abdominal-fat'
ON CONFLICT DO NOTHING;

INSERT INTO vendors (
  name,
  slug,
  website,
  affiliate_status,
  sponsor_status,
  product_categories,
  coa_available,
  third_party_testing,
  batch_testing,
  heavy_metal_testing,
  purity_testing,
  sterility_testing,
  public_claim_risk,
  regulatory_risk,
  risk_label,
  editorial_score,
  disabled,
  status,
  last_reviewed,
  reviewer_notes
)
VALUES
  ('Transparent Testing Lab Index', 'transparent-testing-lab-index', 'https://peptidefactchecks.com/vendors/transparent-testing-lab-index', 'none', 'none', ARRAY['testing education'], true, true, true, true, true, NULL, 'low', 'low', 'no_affiliate_relationship', 88, false, 'published', CURRENT_DATE, 'Educational placeholder for testing transparency reviews.'),
  ('Northstar Wellness Review', 'northstar-wellness-review', 'https://peptidefactchecks.com/vendors/northstar-wellness-review', 'none', 'none', ARRAY['clinic review'], NULL, NULL, NULL, NULL, NULL, NULL, 'medium', 'medium', 'unverified', 52, false, 'review', NULL, 'Needs documentation before public recommendation.'),
  ('BatchProof Example Vendor', 'batchproof-example-vendor', 'https://peptidefactchecks.com/vendors/batchproof-example-vendor', 'affiliate_pending', 'none', ARRAY['vendor transparency'], true, true, true, true, true, true, 'medium', 'medium', 'affiliate_relationship_present', 71, false, 'review', NULL, 'Affiliate disabled until compliance review.'),
  ('Signal Health Claims Review', 'signal-health-claims-review', 'https://peptidefactchecks.com/vendors/signal-health-claims-review', 'none', 'none', ARRAY['vendor claims'], false, false, false, false, false, false, 'high', 'high', 'avoid_until_reviewed', 24, true, 'archived', NULL, 'Excluded from recommendation modules.'),
  ('COA Literacy Resource', 'coa-literacy-resource', 'https://peptidefactchecks.com/vendors/coa-literacy-resource', 'none', 'none', ARRAY['education'], true, true, true, true, true, NULL, 'low', 'low', 'no_affiliate_relationship', 91, false, 'published', CURRENT_DATE, 'Non-affiliate educational resource.')
ON CONFLICT (slug) DO UPDATE SET
  affiliate_status = EXCLUDED.affiliate_status,
  sponsor_status = EXCLUDED.sponsor_status,
  product_categories = EXCLUDED.product_categories,
  public_claim_risk = EXCLUDED.public_claim_risk,
  regulatory_risk = EXCLUDED.regulatory_risk,
  risk_label = EXCLUDED.risk_label,
  editorial_score = EXCLUDED.editorial_score,
  disabled = EXCLUDED.disabled,
  status = EXCLUDED.status,
  last_reviewed = EXCLUDED.last_reviewed,
  reviewer_notes = EXCLUDED.reviewer_notes;

WITH claim AS (
  SELECT id FROM claims WHERE slug = 'tesamorelin-hiv-lipodystrophy-abdominal-fat'
)
INSERT INTO content_drafts (
  claim_id,
  platform,
  content_type,
  title,
  script,
  caption,
  description,
  article_body,
  disclosure_required,
  disclosure_text,
  status,
  metadata
)
SELECT
  claim.id,
  draft.platform::platform_target,
  draft.content_type::content_type,
  draft.title,
  draft.script,
  draft.caption,
  draft.description,
  draft.article_body,
  true,
  'Disclosure: Some links may be affiliate links. PeptideCheck may earn a commission, but verdicts are based on evidence, transparency, and claim risk, not commission rate.',
  draft.status::content_status,
  '{"seed": true}'::jsonb
FROM claim
CROSS JOIN (
  VALUES
    ('website', 'claim_page', 'Tesamorelin for HIV-associated lipodystrophy: Evidence Check', NULL, NULL, 'Seeded claim page.', '# Tesamorelin for HIV-associated lipodystrophy: Evidence Check', 'published'),
    ('instagram', 'reel_script', 'Tesamorelin evidence card', 'Everyone is asking whether tesamorelin is actually FDA-approved. The narrow answer: FDA labeling supports EGRIFTA WR for reducing excess abdominal fat in adults with HIV-associated lipodystrophy. It does not support ordinary weight-loss claims. Full evidence card is on PeptideCheck.', 'Tesamorelin claim check: supported only in the narrow labeled context. Grade A. Not a general weight-loss claim.', 'Instagram Reel draft.', NULL, 'approved'),
    ('tiktok', 'reel_script', 'Tesamorelin TikTok evidence card', 'Tesamorelin has one important labeled context. EGRIFTA WR is indicated for reducing excess abdominal fat in adults with HIV-associated lipodystrophy. That is not the same as a broad weight-loss peptide claim. Evidence card on PeptideCheck.', 'Tesamorelin evidence check. Narrow FDA-labeled context, not a broad weight-loss claim.', 'TikTok draft.', NULL, 'approved'),
    ('newsletter', 'newsletter_brief', 'Tesamorelin evidence brief', NULL, 'Tesamorelin has a narrow FDA-labeled context; do not generalize it into ordinary weight-loss claims.', 'Newsletter brief.', NULL, 'approved')
) AS draft(platform, content_type, title, script, caption, description, article_body, status)
ON CONFLICT DO NOTHING;

INSERT INTO affiliate_placements (
  vendor_id,
  page_url,
  destination_url,
  campaign,
  placement_location,
  disclosure_required,
  disclosure_text,
  compliance_status,
  status,
  last_reviewed
)
SELECT
  v.id,
  '/best/peptide-testing-checklist',
  'https://peptidefactchecks.com/best/peptide-testing-checklist',
  'lead-magnet',
  'testing-checklist-resource',
  true,
  'Disclosure: Some links may be affiliate links. PeptideCheck may earn a commission, but verdicts are based on evidence, transparency, and claim risk, not commission rate.',
  'approved',
  'published',
  CURRENT_DATE
FROM vendors v
WHERE v.slug = 'coa-literacy-resource'
ON CONFLICT DO NOTHING;

WITH claim_rows AS (
  SELECT *
  FROM (VALUES
    ('bpc-157', 'bpc-157-tendon-healing-humans', 'BPC-157 improves tendon healing in humans.', 'efficacy', 'tendon healing', 'high'),
    ('bpc-157', 'bpc-157-gut-health-humans', 'BPC-157 improves gut health symptoms in humans.', 'efficacy', 'gut health', 'high'),
    ('bpc-157', 'bpc-157-injection-protocol-safety', 'BPC-157 injection protocols are safe for self-administration.', 'dosage', 'self-administration safety', 'critical'),
    ('tb-500', 'tb-500-soft-tissue-recovery-humans', 'TB-500 speeds soft tissue recovery in humans.', 'efficacy', 'soft tissue recovery', 'high'),
    ('tb-500', 'tb-500-athletic-recovery', 'TB-500 improves athletic recovery.', 'efficacy', 'athletic recovery', 'medium'),
    ('tb-500', 'tb-500-regulatory-status', 'TB-500 is legally available for human use.', 'regulatory_status', 'regulatory status', 'high'),
    ('ghk-cu', 'ghk-cu-wrinkle-appearance', 'GHK-Cu improves wrinkle appearance.', 'efficacy', 'skin appearance', 'medium'),
    ('ghk-cu', 'ghk-cu-hair-growth', 'GHK-Cu promotes hair growth in humans.', 'efficacy', 'hair appearance', 'medium'),
    ('ghk-cu', 'ghk-cu-coa-vendor-quality', 'GHK-Cu vendors with COAs are automatically trustworthy.', 'vendor_quality', 'vendor quality', 'medium'),
    ('mots-c', 'mots-c-metabolic-health', 'MOTS-c improves metabolic health in humans.', 'efficacy', 'metabolic health', 'high'),
    ('mots-c', 'mots-c-exercise-performance', 'MOTS-c improves exercise performance.', 'efficacy', 'exercise performance', 'medium'),
    ('mots-c', 'mots-c-weight-loss-claims', 'MOTS-c is a proven weight-loss peptide.', 'efficacy', 'weight loss', 'high'),
    ('semax', 'semax-focus-humans', 'Semax improves focus in humans.', 'efficacy', 'focus', 'medium'),
    ('semax', 'semax-anxiety-treatment', 'Semax treats anxiety.', 'efficacy', 'anxiety', 'high'),
    ('semax', 'semax-nootropic-regulatory-status', 'Semax has clear legal status for U.S. consumer use.', 'regulatory_status', 'regulatory status', 'high'),
    ('epitalon', 'epitalon-longevity-humans', 'Epitalon extends human lifespan.', 'efficacy', 'longevity', 'high'),
    ('epitalon', 'epitalon-sleep-quality', 'Epitalon improves sleep quality.', 'efficacy', 'sleep quality', 'medium'),
    ('epitalon', 'epitalon-telomere-claims', 'Epitalon lengthens telomeres in humans.', 'mechanism', 'telomeres', 'high'),
    ('ipamorelin', 'ipamorelin-body-composition', 'Ipamorelin improves body composition.', 'efficacy', 'body composition', 'high'),
    ('ipamorelin', 'ipamorelin-gh-release', 'Ipamorelin increases growth hormone release.', 'mechanism', 'growth hormone release', 'high'),
    ('ipamorelin', 'ipamorelin-stacking-protocols', 'Ipamorelin stacking protocols are safe.', 'dosage', 'stacking safety', 'critical'),
    ('sermorelin', 'sermorelin-gh-stimulation', 'Sermorelin stimulates growth hormone release.', 'mechanism', 'growth hormone stimulation', 'medium'),
    ('sermorelin', 'sermorelin-anti-aging', 'Sermorelin is proven for anti-aging.', 'efficacy', 'anti-aging', 'high'),
    ('sermorelin', 'sermorelin-compounded-status', 'Compounded sermorelin claims are low regulatory risk.', 'regulatory_status', 'compounded regulatory status', 'high'),
    ('tesamorelin', 'tesamorelin-general-weight-loss', 'Tesamorelin is proven for general weight loss.', 'efficacy', 'general weight loss', 'high'),
    ('tesamorelin', 'tesamorelin-visceral-fat-context', 'Tesamorelin reduces visceral fat only in its studied/labeled context.', 'efficacy', 'visceral fat context', 'medium'),
    ('melanotan-ii', 'melanotan-ii-tanning-safety', 'Melanotan II is a safe tanning peptide.', 'safety', 'tanning safety', 'high'),
    ('melanotan-ii', 'melanotan-ii-side-effects', 'Melanotan II side effects are minimal.', 'side_effect', 'side effects', 'high'),
    ('melanotan-ii', 'melanotan-ii-sexual-function', 'Melanotan II improves sexual function.', 'efficacy', 'sexual function', 'high')
  ) AS rows(peptide_slug, slug, claim_text, claim_type, outcome, risk_level)
)
INSERT INTO claims (
  peptide_id,
  claim_text,
  slug,
  claim_type,
  outcome,
  population,
  confidence_score,
  risk_level,
  regulatory_risk,
  risk_flags,
  status,
  publication_status,
  reviewer_notes
)
SELECT
  p.id,
  cr.claim_text,
  cr.slug,
  cr.claim_type::claim_type,
  cr.outcome,
  'humans',
  45,
  cr.risk_level::risk_level,
  CASE WHEN cr.risk_level IN ('high', 'critical') THEN 'high'::risk_level ELSE 'medium'::risk_level END,
  CASE WHEN cr.risk_level IN ('high', 'critical') THEN ARRAY['manual_review_required'] ELSE ARRAY['evidence_review_required'] END,
  CASE WHEN cr.risk_level IN ('high', 'critical') THEN 'medical_claim_risk'::review_status ELSE 'needs_source_check'::review_status END,
  'draft',
  'Seeded MVP claim backlog. Evidence retrieval and human review required before publication.'
FROM claim_rows cr
JOIN peptides p ON p.slug = cr.peptide_slug
WHERE cr.slug <> 'tesamorelin-hiv-lipodystrophy-abdominal-fat'
ON CONFLICT (slug) DO NOTHING;
