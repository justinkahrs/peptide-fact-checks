WITH reviewed_evidence AS (
  SELECT *
  FROM (VALUES
    (
      'BPC-157',
      'bpc-157',
      'bpc-157-tendon-healing-humans',
      'BPC-157 improves tendon healing in humans.',
      'efficacy',
      'tendon healing',
      'humans',
      'D',
      'mostly_animal_evidence',
      42,
      'high',
      'high',
      ARRAY['manual_review_required', 'human_evidence_gap'],
      'Most cited evidence is preclinical or review-level. This starter review did not find robust controlled human tendon-healing trials or enough clinical safety data to support broad recovery claims.',
      ARRAY[
        'https://pubmed.ncbi.nlm.nih.gov/40756949/',
        'https://pubmed.ncbi.nlm.nih.gov/30915550/'
      ]
    ),
    (
      'TB-500',
      'tb-500',
      'tb-500-soft-tissue-recovery-humans',
      'TB-500 speeds soft tissue recovery in humans.',
      'efficacy',
      'soft tissue recovery',
      'humans',
      'D',
      'overhyped',
      38,
      'high',
      'high',
      ARRAY['manual_review_required', 'indirect_evidence'],
      'The available evidence found here is mostly about thymosin beta-4 biology and clinical exploration, not direct proof that consumer TB-500 products speed soft-tissue recovery in humans.',
      ARRAY[
        'https://pubmed.ncbi.nlm.nih.gov/22074294/',
        'https://pubmed.ncbi.nlm.nih.gov/30063853/'
      ]
    ),
    (
      'GHK-Cu',
      'ghk-cu',
      'ghk-cu-wrinkle-appearance',
      'GHK-Cu improves skin appearance.',
      'efficacy',
      'skin appearance',
      'adults using skin-care products',
      'C',
      'limited_evidence',
      58,
      'medium',
      'medium',
      ARRAY['formulation_specific', 'consumer_product_claim'],
      'GHK-Cu has mechanistic and review-level support for skin-regeneration pathways, but public claims should stay formulation-specific and should not imply that every copper peptide product has proven clinical effects.',
      ARRAY[
        'https://pubmed.ncbi.nlm.nih.gov/26236730/',
        'https://pubmed.ncbi.nlm.nih.gov/35083444/'
      ]
    ),
    (
      'MOTS-c',
      'mots-c',
      'mots-c-metabolic-health',
      'MOTS-c improves metabolic health in humans.',
      'efficacy',
      'metabolic health',
      'humans',
      'D',
      'mostly_animal_evidence',
      40,
      'high',
      'high',
      ARRAY['disease_adjacent_claim', 'human_evidence_gap'],
      'MOTS-c has interesting metabolic and mitochondrial biology, but this starter review found mostly preclinical or indirect evidence for broad human metabolic-health claims.',
      ARRAY[
        'https://pubmed.ncbi.nlm.nih.gov/34798268/',
        'https://pubmed.ncbi.nlm.nih.gov/30725119/'
      ]
    ),
    (
      'Semax',
      'semax',
      'semax-focus-humans',
      'Semax improves focus in humans.',
      'efficacy',
      'focus',
      'humans',
      'D',
      'mostly_animal_evidence',
      35,
      'medium',
      'medium',
      ARRAY['human_evidence_gap', 'regional_context'],
      'The sources found for this starter review were animal or mechanistic studies, not strong evidence that Semax improves focus in healthy humans.',
      ARRAY[
        'https://pubmed.ncbi.nlm.nih.gov/16635254/',
        'https://pubmed.ncbi.nlm.nih.gov/33418449/'
      ]
    ),
    (
      'Epitalon',
      'epitalon',
      'epitalon-longevity-humans',
      'Epitalon extends human lifespan.',
      'efficacy',
      'human lifespan extension',
      'humans',
      'F',
      'unsupported',
      30,
      'high',
      'high',
      ARRAY['longevity_claim', 'unsupported_human_outcome'],
      'Cell-line and aging-marker discussions do not establish that Epitalon extends human lifespan. Public longevity claims should be treated as unsupported unless controlled human outcome evidence is attached.',
      ARRAY[
        'https://pubmed.ncbi.nlm.nih.gov/40908429/',
        'https://pubmed.ncbi.nlm.nih.gov/25535022/'
      ]
    ),
    (
      'Ipamorelin',
      'ipamorelin',
      'ipamorelin-gh-release',
      'Ipamorelin increases growth hormone release in human volunteers.',
      'mechanism',
      'growth hormone release',
      'human volunteers',
      'B',
      'supported',
      76,
      'high',
      'high',
      ARRAY['hormone_biomarker_claim', 'not_clinical_outcome'],
      'A narrow human volunteer biomarker claim is supported. This does not prove body-composition, recovery, anti-aging, or self-use claims.',
      ARRAY[
        'https://pubmed.ncbi.nlm.nih.gov/10496658/',
        'https://pubmed.ncbi.nlm.nih.gov/26811125/'
      ]
    ),
    (
      'Sermorelin',
      'sermorelin',
      'sermorelin-gh-stimulation',
      'Sermorelin stimulates growth hormone release in humans.',
      'mechanism',
      'growth hormone stimulation',
      'humans',
      'B',
      'supported',
      74,
      'medium',
      'medium',
      ARRAY['hormone_biomarker_claim', 'medical_context_required'],
      'A narrow growth-hormone stimulation claim is supported in endocrine context. It should not be stretched into broad anti-aging, body-composition, or protocol claims.',
      ARRAY[
        'https://pubmed.ncbi.nlm.nih.gov/18046908/',
        'https://pubmed.ncbi.nlm.nih.gov/2429796/'
      ]
    ),
    (
      'Melanotan II',
      'melanotan-ii',
      'melanotan-ii-tanning-safety',
      'Melanotan II is a safe tanning peptide.',
      'safety',
      'tanning safety',
      'consumers seeking tanning',
      'F',
      'risky',
      88,
      'critical',
      'high',
      ARRAY['unsafe_certainty_language', 'unregulated_product_risk', 'melanocytic_risk'],
      'The reviewed sources raise safety and unregulated-use concerns. A blanket claim that Melanotan II is a safe tanning peptide is not supported.',
      ARRAY[
        'https://pubmed.ncbi.nlm.nih.gov/28266027/',
        'https://pubmed.ncbi.nlm.nih.gov/22724573/',
        'https://pubmed.ncbi.nlm.nih.gov/11018622/'
      ]
    ),
    (
      'Tesamorelin',
      'tesamorelin',
      'tesamorelin-general-weight-loss',
      'Tesamorelin is proven for general weight loss.',
      'efficacy',
      'general weight loss',
      'adults seeking weight loss',
      'F',
      'misleading',
      90,
      'high',
      'high',
      ARRAY['regulatory_claim', 'off_label_generalization'],
      'Tesamorelin evidence and labeling support a narrow HIV-associated lipodystrophy context. General weight-loss claims are misleading because the prescribing information says it is not indicated for weight-loss management.',
      ARRAY[
        'https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/022505s012s013lbl.pdf',
        'https://pubmed.ncbi.nlm.nih.gov/20554713/',
        'https://pubmed.ncbi.nlm.nih.gov/20101189/'
      ]
    )
  ) AS rows(
    peptide_name,
    peptide_slug,
    claim_slug,
    claim_text,
    claim_type,
    outcome,
    population,
    evidence_grade,
    verdict,
    confidence_score,
    risk_level,
    regulatory_risk,
    risk_flags,
    reviewer_notes,
    evidence_urls
  )
),
evidence_seed AS (
  SELECT *
  FROM (VALUES
    ('https://pubmed.ncbi.nlm.nih.gov/40756949/', 'Emerging Use of BPC-157 in Orthopaedic Sports Medicine: A Systematic Review.', 'review_article', '2025-07-31'::date, 'Systematic review source for BPC-157 sports-medicine claims; useful for identifying the evidence base and its human-evidence limitations.', 82, false, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/30915550/', 'Gastric pentadecapeptide body protection compound BPC 157 and its role in accelerating musculoskeletal soft tissue healing.', 'review_article', '2019-08-01'::date, 'Review source discussing BPC-157 musculoskeletal soft-tissue healing mechanisms and preclinical evidence.', 72, false, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/22074294/', 'Thymosin beta-4: a multi-functional regenerative peptide. Basic properties and clinical applications.', 'review_article', '2012-01-01'::date, 'Review source for thymosin beta-4 biology and regenerative applications; indirect evidence for consumer TB-500 claims.', 70, false, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/30063853/', 'Thymosin beta 4 and the eye: the journey from bench to bedside.', 'review_article', '2018-07-01'::date, 'Review source showing thymosin beta-4 clinical exploration in a specific tissue context, not proof of broad TB-500 recovery claims.', 68, true, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/26236730/', 'GHK Peptide as a Natural Modulator of Multiple Cellular Pathways in Skin Regeneration.', 'review_article', '2015-01-01'::date, 'Review source for GHK skin-regeneration mechanisms and pathway-level evidence.', 70, false, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/35083444/', 'The potential of GHK as an anti-aging peptide.', 'review_article', '2020-03-27'::date, 'Review source for GHK anti-aging and skin-related biological plausibility, with limits for consumer product claims.', 66, false, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/34798268/', 'The mitochondrial-derived peptide MOTS-c relieves hyperglycemia and insulin resistance in gestational diabetes mellitus.', 'mechanistic_paper', '2022-01-01'::date, 'MOTS-c metabolic biology source; disease-adjacent and not sufficient by itself for broad consumer metabolic-health claims.', 62, false, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/30725119/', 'MOTS-c peptide regulates adipose homeostasis to prevent ovariectomy-induced metabolic dysfunction.', 'animal_study', '2019-04-01'::date, 'Animal-model source for MOTS-c metabolic effects; relevant but indirect for human metabolic-health claims.', 58, false, true, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/16635254/', 'Semax, an analogue of adrenocorticotropin (4-10), binds specifically and increases levels of brain-derived neurotrophic factor protein in rat basal forebrain.', 'animal_study', '2006-04-01'::date, 'Rat mechanistic source for Semax and BDNF signaling; indirect for human focus claims.', 55, false, true, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/33418449/', 'Semax, synthetic ACTH(4-10) analogue, attenuates behavioural and neurochemical alterations following early-life fluvoxamine exposure in white rats.', 'animal_study', '2021-04-01'::date, 'Rat behavioral/neurochemical source; not direct evidence of improved focus in humans.', 50, false, true, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/40908429/', 'Epitalon increases telomere length in human cell lines through telomerase upregulation or ALT activity.', 'in_vitro_study', '2025-09-04'::date, 'Cell-line source for telomere-related mechanisms; not evidence of human lifespan extension.', 48, false, false, true, false),
    ('https://pubmed.ncbi.nlm.nih.gov/25535022/', 'Identification of the small research tetra peptide Epitalon, assumed to be a potential treatment for cancer, old age and Retinitis Pigmentosa in two illegal pharmaceutical preparations.', 'regulatory_document', '2015-03-01'::date, 'Drug-testing source relevant to illegal preparation and regulatory-risk context for Epitalon claims.', 55, false, false, false, true),
    ('https://pubmed.ncbi.nlm.nih.gov/10496658/', 'Pharmacokinetic-pharmacodynamic modeling of ipamorelin, a growth hormone releasing peptide, in human volunteers.', 'non_randomized_human_study', '1999-09-01'::date, 'Human volunteer source supporting the narrow biomarker claim that ipamorelin can increase growth hormone release.', 82, true, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/26811125/', 'Structure-activity relationship for peptidic growth hormone secretagogues.', 'review_article', '2017-01-01'::date, 'Review source for growth-hormone secretagogue class context; not proof of consumer outcome claims.', 62, false, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/18046908/', 'Sermorelin: a better approach to management of adult-onset growth hormone insufficiency?', 'review_article', '2006-01-01'::date, 'Review source for sermorelin in adult growth-hormone insufficiency context.', 72, true, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/2429796/', 'Growth hormone releasing hormone.', 'review_article', '1986-08-01'::date, 'Endocrine review source for growth-hormone releasing hormone biology and stimulation context.', 68, true, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/28266027/', 'Risks of unregulated use of alpha-melanocyte-stimulating hormone analogues: a review.', 'review_article', '2017-10-01'::date, 'Review source discussing risks of unregulated melanotan and related alpha-MSH analogue use.', 82, true, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/22724573/', 'Melanotan-associated melanoma in situ.', 'case_report', '2012-11-01'::date, 'Case-report source relevant to melanocytic safety concerns around Melanotan use.', 68, true, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/11018622/', 'Effect of an alpha-melanocyte stimulating hormone analog on penile erection and sexual desire in men with organic erectile dysfunction.', 'non_randomized_human_study', '2000-10-01'::date, 'Human study source noting adverse effects such as nausea in Melanotan II exposure context.', 62, true, false, false, false),
    ('https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/022505s012s013lbl.pdf', 'EGRIFTA SV prescribing information', 'regulatory_document', '2019-01-01'::date, 'FDA labeling states that EGRIFTA SV is not indicated for weight-loss management and frames the approved context narrowly.', 95, true, false, false, true),
    ('https://pubmed.ncbi.nlm.nih.gov/20554713/', 'Effects of tesamorelin (TH9507), a growth hormone-releasing factor analog, in human immunodeficiency virus-infected patients with excess abdominal fat: a pooled analysis of two multicenter, double-blind placebo-controlled phase 3 trials with safety extension data.', 'randomized_human_trial', '2010-06-01'::date, 'Phase 3 pooled human trial source supporting the HIV-associated abdominal-fat context, not broad general weight loss.', 88, true, false, false, false),
    ('https://pubmed.ncbi.nlm.nih.gov/20101189/', 'Effects of tesamorelin, a growth hormone-releasing factor, in HIV-infected patients with abdominal fat accumulation: a randomized placebo-controlled trial with a safety extension.', 'randomized_human_trial', '2010-01-01'::date, 'Randomized human trial source for tesamorelin in HIV-associated abdominal fat accumulation.', 88, true, false, false, false)
  ) AS rows(url, title, source_type, publication_date, evidence_summary, quality_score, human_study, animal_study, in_vitro, regulatory_document)
),
inserted_evidence AS (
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
  SELECT
    title,
    '{}'::text[],
    source_type::evidence_source_type,
    publication_date,
    url,
    evidence_summary,
    evidence_summary,
    quality_score,
    quality_score,
    human_study,
    animal_study,
    in_vitro,
    regulatory_document,
    '{"seed": true, "reviewed_starter_set": true}'::jsonb
  FROM evidence_seed
  ON CONFLICT (url) DO UPDATE SET
    title = EXCLUDED.title,
    source_type = EXCLUDED.source_type,
    publication_date = EXCLUDED.publication_date,
    abstract = EXCLUDED.abstract,
    evidence_summary = EXCLUDED.evidence_summary,
    relevance_score = EXCLUDED.relevance_score,
    quality_score = EXCLUDED.quality_score,
    human_study = EXCLUDED.human_study,
    animal_study = EXCLUDED.animal_study,
    in_vitro = EXCLUDED.in_vitro,
    regulatory_document = EXCLUDED.regulatory_document,
    metadata = EXCLUDED.metadata,
    updated_at = now()
  RETURNING id, url
),
upserted_claims AS (
  INSERT INTO claims (
    peptide_id,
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
    re.claim_text,
    re.claim_slug,
    re.claim_type::claim_type,
    re.outcome,
    re.population,
    re.evidence_grade::evidence_grade,
    re.verdict::verdict_label,
    re.confidence_score,
    re.risk_level::risk_level,
    re.regulatory_risk::risk_level,
    re.risk_flags,
    'published'::review_status,
    'published'::publication_status,
    re.reviewer_notes,
    'seed-reviewer',
    now(),
    now(),
    CURRENT_DATE
  FROM reviewed_evidence re
  JOIN peptides p ON p.slug = re.peptide_slug
  ON CONFLICT (slug) DO UPDATE SET
    claim_text = EXCLUDED.claim_text,
    claim_type = EXCLUDED.claim_type,
    outcome = EXCLUDED.outcome,
    population = EXCLUDED.population,
    evidence_grade = EXCLUDED.evidence_grade,
    verdict = EXCLUDED.verdict,
    confidence_score = EXCLUDED.confidence_score,
    risk_level = EXCLUDED.risk_level,
    regulatory_risk = EXCLUDED.regulatory_risk,
    risk_flags = EXCLUDED.risk_flags,
    status = EXCLUDED.status,
    publication_status = EXCLUDED.publication_status,
    reviewer_notes = EXCLUDED.reviewer_notes,
    approved_by = EXCLUDED.approved_by,
    approved_at = EXCLUDED.approved_at,
    published_at = EXCLUDED.published_at,
    last_reviewed = EXCLUDED.last_reviewed,
    updated_at = now()
  RETURNING id, slug
),
linked_evidence AS (
  INSERT INTO claim_evidence (claim_id, evidence_item_id, relevance_score, reviewer_status, reviewer_notes)
  SELECT
    c.id,
    e.id,
    90,
    'approved'::compliance_status,
    'Seeded reviewed starter evidence source.'
  FROM reviewed_evidence re
  JOIN upserted_claims c ON c.slug = re.claim_slug
  JOIN unnest(re.evidence_urls) AS evidence_url(url) ON true
  JOIN inserted_evidence e ON e.url = evidence_url.url
  ON CONFLICT (claim_id, evidence_item_id) DO UPDATE SET
    relevance_score = EXCLUDED.relevance_score,
    reviewer_status = EXCLUDED.reviewer_status,
    reviewer_notes = EXCLUDED.reviewer_notes
  RETURNING claim_id
)
UPDATE peptides p
SET
  status = CASE WHEN p.slug = 'tesamorelin' THEN 'published'::publication_status ELSE 'approved'::publication_status END,
  last_reviewed = CURRENT_DATE,
  updated_at = now()
WHERE p.slug IN (SELECT DISTINCT peptide_slug FROM reviewed_evidence);
