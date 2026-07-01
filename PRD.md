Product Requirements Document

Product Name

Peptide Fact Checks

One-Liner

An evidence-first peptide fact-checking media engine that monitors peptide discourse, verifies claims against scientific and regulatory sources, publishes short-form viral content, and monetizes through ads, affiliate links, premium research access, and brand transparency tools.

Product Vision

Peptide Fact Checks will become the most trusted consumer-facing peptide intelligence platform on the internet.

The product exists to separate peptide hype from evidence. It will track what people are saying across Reddit, social media, vendor blogs, news, and research sources, then convert trending claims into fact-checked content for Instagram, YouTube Shorts, TikTok, the website, newsletter, and a searchable peptide claim database.

The key brand promise:

Peptide claims, graded by evidence.

Peptide Fact Checks should be willing to publish negative, skeptical, or commercially inconvenient findings. Trust is the core asset. Monetization must never override the fact-checking verdict.

Business Objective

Build a self-hosted automated media and research platform that can:

1. Detect trending peptide claims early.
2. Turn claims into evidence-graded fact checks.
3. Publish short-form social content at scale.
4. Drive traffic to SEO pages and peptide claim database pages.
5. Monetize through Google ads, affiliate links, sponsored transparency audits, premium subscriptions, email products, and brand comparison pages.
6. Maintain editorial credibility through evidence grading, source transparency, and clear affiliate disclosure.

Target Users

Primary Users

1. Peptide-Curious Consumers

People who have heard about peptides from Reddit, TikTok, YouTube, podcasts, gyms, longevity influencers, or clinics and want to know what is real.

Needs:

* Is this peptide legit?
* Is this claim backed by human studies?
* Is this legal?
* Is this safe?
* Is this vendor trustworthy?
* What are the red flags?

2. Biohackers and Longevity Enthusiasts

Users already familiar with peptides who want deeper evidence summaries, regulatory updates, and vendor transparency.

Needs:

* Evidence summaries
* Claim comparison
* Peptide-by-peptide database
* Regulatory alerts
* Clinical trial monitoring
* Vendor transparency scoring

3. Content Consumers

People who discover Peptide Fact Checks through viral short-form content.

Needs:

* Fast answers
* Strong hooks
* Shareable verdicts
* Simple explanations
* Links to deeper research

4. Affiliate Buyers

Users considering a purchase or service who want safer, more transparent, more compliant options.

Needs:

* Brand comparisons
* COA/testing explanations
* Vendor red flags
* Disclosure of affiliate relationship
* Alternative products or services

Secondary Users

5. Brands and Vendors

Compliant vendors that want transparency scoring, visibility, or affiliate placement.

Needs:

* Profile page
* Transparency score
* COA review
* Claim-risk review
* Affiliate onboarding

6. Researchers, Clinicians, and Writers

Users who want structured peptide evidence summaries.

Needs:

* Searchable database
* Source citations
* Claim-level grading
* Exportable summaries
* Premium research briefings

Product Principles

1. Evidence Before Monetization

Every claim must be graded based on evidence first. Affiliate availability must not influence verdicts.

2. Negative Content Is Valuable

A skeptical fact check can still monetize through ads, newsletter capture, premium database access, safer alternatives, and education products.

3. No Unsupported Medical Claims

The platform must not claim that a peptide treats, cures, prevents, or diagnoses disease unless supported by approved labeling or high-quality clinical evidence and presented within compliant boundaries.

4. Clear Separation of Editorial and Commercial Content

Affiliate links, sponsored placements, vendor partnerships, and ads must be clearly disclosed.

5. Human Review for High-Risk Content

Automated drafting is acceptable. Automated publishing without review is not acceptable for high-risk health, legal, regulatory, or vendor-related claims.

6. Every Viral Claim Gets Reduced to an Atomic Claim

The system should not fact-check vague hype. It should extract specific claims that can be verified.

Example:

Bad:

BPC-157 is amazing.

Good:

BPC-157 improves tendon healing in humans.

Scope

MVP Scope

The MVP will include:

1. Source ingestion from Reddit, RSS feeds, PubMed, FDA pages, ClinicalTrials.gov, vendor blogs, and manually added URLs.
2. Peptide and claim extraction.
3. Evidence retrieval and summarization.
4. Claim grading system.
5. Human review dashboard.
6. Short-form script generation.
7. Caption generation.
8. Website article generation.
9. Mixpost social publishing integration.
10. WordPress, Ghost, or headless CMS publishing.
11. Affiliate disclosure insertion.
12. Basic analytics dashboard.
13. Peptide claim database.
14. Vendor transparency database.
15. Admin workflow for approval, rejection, and revision.

Post-MVP Scope

Post-MVP can include:

1. Automated video rendering with Remotion or FFmpeg.
2. Voiceover generation.
3. AI-generated visual assets.
4. Premium user accounts.
5. Paid peptide research database.
6. Newsletter automation.
7. Brand portal.
8. Vendor document upload and COA analysis.
9. API access.
10. Community voting on claims.
11. Browser extension.
12. Mobile app.
13. Personalized alerts.

Non-Goals

The product will not:

1. Provide personalized medical advice.
2. Recommend dosing.
3. Tell users to buy a peptide for a disease or condition.
4. Publish unreviewed high-risk medical claims.
5. Hide affiliate incentives.
6. Automatically republish Reddit content without transformation and compliance checks.
7. Present anecdotes as clinical evidence.
8. Make unsupported vendor claims.
9. Create fake expert personas.
10. Impersonate doctors, researchers, regulatory agencies, or labs.

Core User Journey

Journey 1: Social Discovery

1. User sees a short-form video.
2. Video fact-checks a viral peptide claim.
3. User clicks link in bio.
4. User lands on a peptide claim page.
5. Page shows verdict, evidence grade, source summary, risks, and disclosures.
6. User sees related claims, vendor transparency info, and email capture.
7. User either clicks an affiliate link, views ads, signs up for newsletter, or joins premium database.

Journey 2: Search Discovery

1. User searches “BPC-157 tendon healing evidence.”
2. User lands on Peptide Fact Checks SEO page.
3. Page answers the query directly.
4. Page links to claim database, studies, regulatory notes, and brand transparency table.
5. User monetizes through ad impression, affiliate click, newsletter signup, or premium upgrade.

Journey 3: Trend to Content Pipeline

1. System detects a rising Reddit thread or news item.
2. System extracts peptide names and claims.
3. System searches evidence sources.
4. System generates a draft verdict.
5. Draft enters human review.
6. Reviewer approves, edits, or rejects.
7. Approved claim becomes:
    * Website article
    * Claim database entry
    * Instagram Reel script
    * YouTube Shorts script
    * Caption
    * Newsletter item
8. System schedules content through Mixpost.
9. Analytics are collected.
10. High-performing topics generate follow-up content.

Core Features

Feature 1: Source Ingestion

Description

The system will monitor peptide-related sources and ingest new content for processing.

Source Types

* Reddit posts and comments
* RSS feeds
* PubMed
* ClinicalTrials.gov
* FDA pages
* FDA warning letters
* Vendor blogs
* Competitor newsletters
* YouTube transcripts
* Manually submitted URLs
* Manually submitted claims

Functional Requirements

* Ingest source title, URL, body text, author/source name, publish date, retrieved date, platform, and metadata.
* Deduplicate by URL, title similarity, and content hash.
* Detect peptide names and aliases.
* Assign source credibility category.
* Assign virality score.
* Store all ingested items in Postgres.
* Preserve original source URL.
* Allow manual source submission.
* Allow source blocking.

Virality Signals

* Reddit upvotes
* Reddit comments
* Post velocity
* Repeated claim appearance
* Keyword frequency
* External backlinks
* YouTube view velocity
* Manual priority flag

Acceptance Criteria

* System can ingest at least 100 source items per day.
* Duplicate sources are detected with at least 90% accuracy.
* Peptide mentions are extracted from source text.
* Admin can view all ingested sources.
* Admin can mark a source as useful, irrelevant, duplicate, or risky.

Feature 2: Peptide Entity Database

Description

The system will maintain a structured database of peptides, aliases, categories, and regulatory notes.

Example Peptides

* BPC-157
* TB-500
* GHK-Cu
* MOTS-c
* Semax
* Epitalon
* Ipamorelin
* Sermorelin
* Tesamorelin
* Melanotan II
* CJC-1295
* AOD-9604
* PT-141
* DSIP
* KPV

Functional Requirements

Each peptide record must include:

* Canonical name
* Aliases
* Category
* Common claimed uses
* Known regulatory issues
* Known safety concerns
* Evidence summary
* SEO slug
* Publication status
* Last reviewed date
* Editorial notes

Acceptance Criteria

* Admin can create, edit, merge, and archive peptide records.
* System can match aliases to canonical peptide records.
* Claim extraction links claims to peptide records.
* Website can generate public peptide pages from database records.

Feature 3: Claim Extraction

Description

The system will convert source content into atomic, fact-checkable claims.

Example Input

People on Reddit are saying BPC-157 helped their shoulder injury heal in two weeks.

Example Output

{
  "peptide": "BPC-157",
  "claim": "BPC-157 accelerates shoulder injury recovery in humans.",
  "claim_type": "efficacy",
  "outcome": "injury recovery",
  "population": "humans",
  "risk_level": "high",
  "source_type": "reddit_anecdote"
}

Claim Types

* Efficacy
* Safety
* Side effect
* Legality
* Vendor quality
* Mechanism
* Dosage
* Route of administration
* Comparison
* Regulatory status
* Cost/value
* Popularity/trend

Functional Requirements

* Extract one or more claims from each source.
* Assign peptide, outcome, population, and claim type.
* Flag high-risk claims.
* Detect claims involving disease treatment.
* Detect dosing claims.
* Detect vendor promotional claims.
* Detect anecdotal-only claims.
* Detect regulatory claims.
* Assign confidence score.

Acceptance Criteria

* Admin can view extracted claims before evidence processing.
* Admin can merge duplicate claims.
* Admin can edit claim wording.
* System flags dosing and disease-treatment claims as high risk.
* System does not publish extracted claims without review.

Feature 4: Evidence Retrieval

Description

The system will retrieve evidence from approved sources to support or refute extracted claims.

Approved Evidence Sources

* PubMed
* ClinicalTrials.gov
* FDA
* NIH
* EMA where relevant
* Peer-reviewed journals
* Official regulatory documents
* Reputable medical or scientific organizations
* Select high-quality news sources for regulatory/business updates

Evidence Types

* Randomized human trial
* Non-randomized human study
* Case report
* Animal study
* In vitro study
* Mechanistic paper
* Review article
* Regulatory document
* Warning letter
* Clinical trial registry
* News report
* Vendor claim
* Anecdote

Functional Requirements

* Search evidence sources based on peptide, aliases, and claim outcome.
* Store evidence title, authors, publication date, source type, URL, abstract/summary, and relevance score.
* Classify evidence level.
* Summarize evidence in plain English.
* Identify whether evidence is human, animal, in vitro, regulatory, anecdotal, or vendor-generated.
* Identify conflicts, limitations, and uncertainty.
* Link evidence items to claims.

Acceptance Criteria

* System retrieves at least 3 evidence items when available.
* System clearly distinguishes human evidence from animal evidence.
* System can produce “no strong evidence found” verdicts.
* Admin can remove irrelevant evidence.
* Admin can add evidence manually.

Feature 5: Evidence Grading

Description

The system will assign evidence grades to each claim.

Evidence Grades

Grade	Meaning
A	Strong human clinical evidence
B	Limited human evidence
C	Animal, in vitro, or mechanistic evidence only
D	Anecdotal, influencer, or vendor claim only
F	Contradicted, misleading, unsafe, or unsupported
R	Regulatory concern or restricted claim

Verdict Labels

* Supported
* Promising but unproven
* Limited evidence
* Mostly animal evidence
* Anecdotal only
* Overhyped
* Unsupported
* Misleading
* Risky
* Regulatory concern
* Unknown

Functional Requirements

* Assign provisional grade automatically.
* Explain why grade was assigned.
* Show evidence count by type.
* Show confidence level.
* Require human review before public display.
* Allow reviewer override.
* Store reviewer override reason.

Acceptance Criteria

* Every public claim must have a grade.
* Every grade must include a plain-English explanation.
* Every reviewer override must be logged.
* High-risk claims cannot be published without manual approval.

Feature 6: Human Review Dashboard

Description

A private admin interface for reviewing claims, evidence, scripts, captions, and article drafts before publication.

Review Statuses

* New source
* Claim extracted
* Evidence retrieved
* Draft generated
* Needs source check
* Medical claim risk
* Legal/regulatory risk
* Affiliate conflict check
* Ready for approval
* Approved
* Rejected
* Published
* Needs update

Functional Requirements

Admins must be able to:

* View source material.
* View extracted claims.
* View evidence items.
* Edit claim wording.
* Edit verdict.
* Edit evidence grade.
* Add reviewer notes.
* Approve or reject draft content.
* Flag claims for legal or medical review.
* Mark content as evergreen, urgent, viral, or sensitive.
* Preview website article.
* Preview social caption.
* Preview video script.
* Send approved content to CMS and Mixpost.

Acceptance Criteria

* No high-risk content can bypass review.
* Every approval is logged with timestamp and reviewer.
* Rejected content remains stored for audit.
* Reviewer can see affiliate relationship before approving vendor-related content.

Feature 7: Content Generation

Description

The system will generate platform-specific content from approved claims and evidence summaries.

Content Types

* Instagram Reel script
* YouTube Shorts script
* TikTok script
* Instagram caption
* YouTube Shorts description
* X thread
* Website article
* Claim database entry
* Newsletter brief
* Vendor comparison blurb

Script Structure

Each short-form script should include:

1. Hook
2. Claim
3. Evidence check
4. Verdict
5. Risk or caveat
6. Call to action
7. Disclosure where relevant

Example Script

Everyone is saying BPC-157 heals injuries.
The claim is that BPC-157 speeds up tendon recovery in humans.
Here is the problem: most of the evidence people cite is animal or mechanistic evidence, not strong human clinical trial evidence.
Verdict: promising but unproven.
That does not mean it is useless. It means Reddit anecdotes are not the same as clinical evidence.
Full evidence card is on Peptide Fact Checks.

Functional Requirements

* Generate content from approved claim data only.
* Include evidence grade in every fact-check script.
* Include disclosure when affiliate links or brand relationships exist.
* Avoid dosing instructions.
* Avoid treatment recommendations.
* Avoid “safe and effective” language unless legally supported.
* Generate multiple hooks per claim.
* Generate multiple captions per claim.
* Support brand tone settings.

Acceptance Criteria

* Generated scripts stay under selected platform length.
* Captions include disclosure when needed.
* Medical claims are phrased cautiously.
* Reviewer can edit all generated text.
* Approved content can be pushed to publishing workflow.

Feature 8: Website and SEO Engine

Description

The website will be the main monetization hub. Social content drives traffic to peptide pages, claim pages, vendor pages, and comparison pages.

Page Types

Peptide Page

Example:

/peptides/bpc-157

Includes:

* Summary verdict
* Evidence overview
* Claimed benefits
* Human evidence
* Animal evidence
* Risks
* Regulatory notes
* Related claims
* Related studies
* Vendor transparency section
* Affiliate disclosure
* Ad slots
* Newsletter signup

Claim Page

Example:

/claims/bpc-157-tendon-healing

Includes:

* Claim
* Verdict
* Evidence grade
* Evidence summary
* Source list
* Risk notes
* Related claims
* Social video embed
* Affiliate disclosure
* Ad slots

Vendor Page

Example:

/vendors/example-brand

Includes:

* Vendor profile
* Affiliate status
* COA availability
* Third-party testing status
* Claim risk
* Regulatory risk
* Editorial score
* Last reviewed date
* Notes
* Links

Comparison Page

Example:

/best/peptide-testing-checklist

Includes:

* Educational framing
* Comparison table
* Affiliate links where compliant
* Disclosure
* Risk warnings
* Alternatives

Functional Requirements

* Generate SEO-friendly slugs.
* Generate meta titles and descriptions.
* Insert structured data where appropriate.
* Insert internal links.
* Insert ad placeholders.
* Insert affiliate disclosure blocks.
* Support manual editor review.
* Support last-reviewed dates.
* Support update alerts when evidence changes.

Acceptance Criteria

* Every public evidence page has a last-reviewed date.
* Every affiliate page has a visible disclosure.
* Every claim page links to evidence sources.
* Every peptide page links to related claims.
* Pages can be published, unpublished, or marked needs update.

Feature 9: Affiliate and Monetization System

Description

The system will support monetization while preserving editorial independence.

Monetization Channels

1. Google ads
2. Affiliate links
3. Sponsored transparency profiles
4. Paid database subscriptions
5. Newsletter sponsorships
6. Lead generation
7. Research reports
8. Brand audits
9. API access

Affiliate Link Rules

Every affiliate link must include:

* Affiliate status
* Disclosure
* Destination URL
* Campaign tracking
* Placement location
* Associated vendor
* Associated claim or page
* Compliance status
* Last reviewed date

Disclosure Language

Default disclosure:

Disclosure: Some links may be affiliate links. Peptide Fact Checks may earn a commission, but verdicts are based on evidence, transparency, and claim risk, not commission rate.

Functional Requirements

* Store affiliate relationships by vendor.
* Automatically insert disclosure blocks.
* Prevent undisclosed affiliate links from publishing.
* Track clicks by page, content piece, and campaign.
* Separate editorial score from commission rate.
* Allow non-affiliate vendors to rank higher than affiliate vendors.

Acceptance Criteria

* No affiliate link can appear without disclosure.
* Admin can view all affiliate placements.
* Admin can disable a vendor globally.
* Admin can mark a vendor as high risk.
* Reports show revenue by peptide, claim, vendor, and platform.

Feature 10: Vendor Transparency Database

Description

A structured vendor database for comparison pages and brand transparency scoring.

Vendor Fields

* Vendor name
* Website
* Affiliate URL
* Affiliate status
* Sponsor status
* Product categories
* COA availability
* Third-party testing
* Testing lab name
* Batch-specific testing
* Heavy metal testing
* Purity testing
* Sterility testing where relevant
* Public claims risk
* Regulatory risk
* Shipping regions
* Refund policy
* Contact transparency
* Editorial score
* Last reviewed date
* Reviewer notes

Vendor Risk Labels

* Low claim risk
* Medium claim risk
* High claim risk
* Unverified
* Avoid until reviewed
* Sponsored profile
* Affiliate relationship present
* No affiliate relationship

Acceptance Criteria

* Vendor pages show affiliate relationship.
* Vendor score can be manually overridden.
* Vendor changes trigger content update alerts.
* High-risk vendors can be excluded from public recommendation modules.

Feature 11: Analytics Dashboard

Description

A dashboard for tracking content performance, SEO performance, revenue, and claim trends.

Metrics

Content Metrics

* Views
* Likes
* Comments
* Shares
* Saves
* Click-through rate
* Watch time
* Completion rate
* Follower growth

Website Metrics

* Pageviews
* Sessions
* Search traffic
* Ad RPM
* Newsletter conversions
* Affiliate clicks
* Affiliate conversion rate
* Revenue per page

Claim Metrics

* Claim virality score
* Number of sources mentioning claim
* Evidence grade
* Risk level
* Content pieces generated
* Revenue generated

Vendor Metrics

* Clicks
* Conversions
* Revenue
* Editorial score
* Risk score
* Refund/complaint notes

Acceptance Criteria

* Dashboard shows top-performing peptides.
* Dashboard shows revenue by content path.
* Dashboard shows claims trending upward.
* Dashboard shows content needing updates.
* Dashboard supports export to CSV.

Feature 12: Alerts and Updates

Description

The system will detect when claims, pages, or verdicts need updating.

Triggers

* New study found
* New FDA update
* New warning letter
* Clinical trial status change
* Vendor transparency change
* High traffic to outdated page
* Social claim spikes
* Manual reviewer flag

Functional Requirements

* Mark affected claims as “needs update.”
* Notify admin.
* Generate update summary.
* Suggest content refresh.
* Preserve old verdict history.

Acceptance Criteria

* Admin can see all claims needing update.
* Public pages show last-reviewed date.
* Version history is stored.
* Updated pages can trigger social follow-up content.

Technical Architecture

Core Stack

* n8n for workflow automation
* Postgres for primary database
* pgvector for semantic search
* Redis for queueing and cache
* MinIO for media storage
* Mixpost for social scheduling
* WordPress, Ghost, Directus, Strapi, or Astro for the website/CMS
* Docker Compose for deployment
* Caddy or Traefik for reverse proxy
* Uptime Kuma for monitoring
* Plausible or Umami for analytics
* Metabase for internal dashboards

AI Stack

* Local LLM via Ollama for cheap tagging/classification
* API-based model for final summaries, scripts, and higher-quality reasoning
* Embeddings for similarity search
* Whisper/faster-whisper for transcripts
* FFmpeg for video processing
* Remotion for programmatic video rendering

Data Flow

Source ingestion
→ deduplication
→ peptide detection
→ claim extraction
→ evidence retrieval
→ evidence grading
→ human review
→ content generation
→ publishing
→ analytics
→ optimization

Data Model

peptides

create table peptides (
  id uuid primary key,
  name text not null,
  aliases text[],
  category text,
  common_claims text[],
  regulatory_notes text,
  safety_notes text,
  evidence_summary text,
  slug text unique,
  status text,
  last_reviewed date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

sources

create table sources (
  id uuid primary key,
  source_type text not null,
  platform text,
  title text,
  url text,
  author text,
  body text,
  published_at timestamptz,
  retrieved_at timestamptz default now(),
  content_hash text,
  virality_score int,
  credibility_score int,
  status text,
  metadata jsonb
);

claims

create table claims (
  id uuid primary key,
  peptide_id uuid references peptides(id),
  claim_text text not null,
  claim_type text,
  outcome text,
  population text,
  evidence_grade text,
  verdict text,
  confidence_score int,
  risk_level text,
  regulatory_risk text,
  source_id uuid references sources(id),
  status text,
  reviewer_notes text,
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

evidence_items

create table evidence_items (
  id uuid primary key,
  claim_id uuid references claims(id),
  title text,
  authors text[],
  source_type text,
  publication_date date,
  url text,
  abstract text,
  evidence_summary text,
  relevance_score int,
  quality_score int,
  human_study boolean,
  animal_study boolean,
  in_vitro boolean,
  regulatory_document boolean,
  created_at timestamptz default now()
);

vendors

create table vendors (
  id uuid primary key,
  name text not null,
  website text,
  affiliate_url text,
  affiliate_status text,
  sponsor_status text,
  coa_available boolean,
  third_party_testing boolean,
  batch_testing boolean,
  heavy_metal_testing boolean,
  sterility_testing boolean,
  public_claim_risk text,
  regulatory_risk text,
  editorial_score int,
  commission_rate numeric,
  last_reviewed date,
  reviewer_notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

content_queue

create table content_queue (
  id uuid primary key,
  claim_id uuid references claims(id),
  platform text,
  content_type text,
  title text,
  script text,
  caption text,
  article_body text,
  disclosure_required boolean,
  disclosure_text text,
  status text,
  scheduled_at timestamptz,
  published_at timestamptz,
  published_url text,
  reviewer_notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

affiliate_clicks

create table affiliate_clicks (
  id uuid primary key,
  vendor_id uuid references vendors(id),
  content_id uuid references content_queue(id),
  page_url text,
  destination_url text,
  campaign text,
  clicked_at timestamptz default now(),
  metadata jsonb
);

Workflow Requirements

Workflow 1: Daily Trend Detector

Trigger:

* Cron, every 6 hours for MVP
* Manual run available

Steps:

1. Pull from approved sources.
2. Deduplicate.
3. Detect peptide names and aliases.
4. Extract claims.
5. Assign virality score.
6. Store source and claim records.
7. Send high-priority claims to review queue.

Output:

* New source records
* New claim records
* Trend report

Workflow 2: Evidence Checker

Trigger:

* New claim created
* Manual reviewer request

Steps:

1. Search approved evidence sources.
2. Retrieve relevant evidence.
3. Classify evidence type.
4. Summarize evidence.
5. Assign provisional evidence grade.
6. Assign risk level.
7. Store evidence items.
8. Send to review dashboard.

Output:

* Evidence records
* Provisional verdict
* Reviewer task

Workflow 3: Review and Approval

Trigger:

* Claim reaches “needs source check”

Steps:

1. Reviewer checks claim wording.
2. Reviewer checks evidence.
3. Reviewer edits grade and verdict.
4. Reviewer approves, rejects, or escalates.
5. Approved claim unlocks content generation.

Output:

* Approved claim
* Rejected claim
* Escalated claim

Workflow 4: Content Generator

Trigger:

* Claim approved

Steps:

1. Generate short-form scripts.
2. Generate captions.
3. Generate website article.
4. Generate claim database entry.
5. Generate newsletter snippet.
6. Insert disclosure where required.
7. Send drafts to review.

Output:

* Content drafts

Workflow 5: Publishing

Trigger:

* Content approved

Steps:

1. Publish article to CMS.
2. Schedule social posts through Mixpost.
3. Store published URLs.
4. Add content to analytics tracking.
5. Trigger internal linking suggestions.

Output:

* Published article
* Scheduled social posts
* Tracking records

Workflow 6: Revenue and Performance Tracker

Trigger:

* Daily cron

Steps:

1. Pull social metrics.
2. Pull site analytics.
3. Pull affiliate clicks and conversions where available.
4. Pull ad revenue where available.
5. Calculate revenue by peptide, claim, page, and platform.
6. Suggest follow-up content.

Output:

* Revenue dashboard
* Follow-up content ideas

Compliance Requirements

Health Claim Safety

The platform must:

* Avoid unsupported treatment claims.
* Avoid dosing instructions.
* Avoid instructing users to inject, combine, cycle, or self-administer peptides.
* Avoid implying that research-use-only products are safe for human use.
* Avoid saying a peptide is safe and effective unless legally supported.
* Avoid disease cure/prevention claims unless supported by approved labeling or strong evidence and reviewed.
* Add caution language to high-risk claims.

Affiliate Disclosure

The platform must:

* Clearly disclose affiliate links.
* Clearly disclose sponsored placements.
* Not allow commission rate to determine editorial ranking.
* Store affiliate relationship metadata.
* Insert disclosure on all monetized pages and captions.

Platform Safety

The platform must:

* Avoid content likely to be treated as medical misinformation.
* Avoid direct purchase calls for high-risk peptides.
* Avoid before/after miracle claims.
* Avoid fake doctors, fake lab coats, or fake authority cues.
* Avoid using Reddit screenshots or usernames without careful review.

Legal/Regulatory Review

Claims requiring additional review:

* Disease treatment claims
* Dosing claims
* Injection instructions
* Prescription-drug-related claims
* Compounded drug claims
* Cancer, diabetes, fertility, obesity, psychiatric, cardiovascular, or pediatric claims
* Vendor accusations
* Claims involving FDA action
* Claims involving illegal or restricted sale

Editorial Guidelines

Approved Tone

* Skeptical
* Clear
* Evidence-first
* Direct
* Consumer-friendly
* Willing to say “unknown”
* Willing to say “overhyped”
* Willing to say “promising but unproven”

Avoided Tone

* Miracle cure
* Biohacker hype
* Anti-doctor conspiracy
* Vendor shill
* Fake certainty
* Fearmongering
* Legal absolutism without source support

Preferred Phrases

The evidence is limited.
The human evidence is not strong yet.
Most claims are based on animal or mechanistic evidence.
This is promising, but not proven.
Anecdotes are not clinical trials.
This claim is overhyped.
This has regulatory risk.
We could not verify this vendor claim.

Avoided Phrases

This peptide heals injuries.
This peptide cures disease.
Safe and effective.
No side effects.
Best peptide for fat loss.
Use this peptide for recovery.
Doctors do not want you to know.
Buy this before it gets banned.
Guaranteed results.

Content Templates

Short-Form Video Template

Hook:
Everyone is saying [peptide] does [claim]. Here is what the evidence actually says.
Claim:
The claim is that [peptide] helps with [specific outcome].
Fact check:
Human evidence: [strong / limited / missing].
Animal evidence: [yes / no].
Mechanism: [brief explanation].
Regulatory concern: [brief explanation].
Verdict:
This is [supported / promising but unproven / overhyped / unsupported / risky].
Bottom line:
Do not treat internet anecdotes like clinical evidence. Check the full evidence card before you believe the claim.
Disclosure:
Some links on our site may be affiliate links, but this verdict is evidence-based.

Claim Page Template

# [Peptide] for [Claim]: Evidence Check
## Verdict
[Short verdict]
## Evidence Grade
[Grade]
## Claim
[Atomic claim]
## What People Are Saying
[Summary of social/vendor/influencer claim]
## What the Evidence Shows
[Plain-English evidence summary]
## Human Evidence
[Summary]
## Animal or Mechanistic Evidence
[Summary]
## Risks and Unknowns
[Summary]
## Regulatory Notes
[Summary]
## Bottom Line
[Practical, cautious summary]
## Sources
[Source list]
## Disclosure
[Affiliate disclosure if applicable]

Vendor Transparency Template

# [Vendor Name] Transparency Review
## Summary
[Short summary]
## Affiliate Status
[Affiliate / Sponsor / No relationship]
## Testing Transparency
COA available: [Yes/No/Unknown]
Third-party testing: [Yes/No/Unknown]
Batch-specific testing: [Yes/No/Unknown]
Heavy metals testing: [Yes/No/Unknown]
Sterility testing: [Yes/No/Unknown]
## Claim Risk
[Low / Medium / High]
## Regulatory Risk
[Low / Medium / High]
## Editorial Score
[Score]
## Notes
[Reviewer notes]
## Disclosure
[Disclosure]

MVP Peptide List

The MVP should launch with 10 peptide pages:

1. BPC-157
2. TB-500
3. GHK-Cu
4. MOTS-c
5. Semax
6. Epitalon
7. Ipamorelin
8. Sermorelin
9. Tesamorelin
10. Melanotan II

MVP Content Library

The MVP should launch with:

* 10 peptide pages
* 30 claim pages
* 30 short-form scripts
* 30 Instagram captions
* 30 YouTube Shorts descriptions
* 10 SEO articles
* 5 vendor transparency pages
* 1 lead magnet
* 1 newsletter signup flow

Lead Magnet

Title

The Peptide Buyer Red Flag Checklist

Purpose

Capture email addresses from social and SEO traffic.

Sections

1. Red flags in vendor claims
2. How to read COAs
3. Research-use-only language
4. Why anecdotes are not evidence
5. Questions to ask a licensed clinician
6. How to spot fake certainty
7. Affiliate disclosure explanation

Admin Roles

Owner

Can manage everything.

Editor

Can edit and approve content.

Research Reviewer

Can review claims, evidence, and grades.

Affiliate Manager

Can manage vendors and links but cannot change editorial verdicts.

Contributor

Can submit sources, claims, and drafts.

Permissions

Action	Owner	Editor	Reviewer	Affiliate Manager	Contributor
Manage users	Yes	No	No	No	No
Edit peptides	Yes	Yes	Yes	No	No
Approve claims	Yes	Yes	Yes	No	No
Publish content	Yes	Yes	No	No	No
Manage vendors	Yes	No	No	Yes	No
Manage affiliate links	Yes	No	No	Yes	No
Change editorial grade	Yes	Yes	Yes	No	No
Submit sources	Yes	Yes	Yes	Yes	Yes

Success Metrics

30-Day MVP Metrics

* 10 peptide pages published
* 30 claim pages published
* 30 short-form videos scheduled or published
* 1,000 website sessions
* 100 email subscribers
* 5 affiliate partners or monetizable vendors identified
* 10 claims fully evidence-graded
* 0 undisclosed affiliate links
* 0 unreviewed high-risk claims published

90-Day Metrics

* 100 claim pages
* 100 short-form videos
* 25,000 monthly website sessions
* 2,500 email subscribers
* $500 monthly revenue
* 20 vendor records
* 10 premium subscribers
* 5 top-ranking SEO pages

12-Month Metrics

* 1,000 claim records
* 100 peptide pages
* 500 short-form videos
* 250,000 monthly website sessions
* 50,000 email subscribers
* $25,000 monthly revenue
* Premium research database live
* Vendor transparency reports monetized
* Peptide Fact Checks recognized as a leading peptide evidence source

Risks

Regulatory Risk

Peptide content can cross into drug promotion, medical claims, or unsafe advice.

Mitigation:

* Human review
* No dosing
* No treatment recommendations
* Clear disclaimers
* Conservative editorial policy

Platform Risk

Instagram, TikTok, YouTube, Google, or affiliate networks may restrict peptide-related content.

Mitigation:

* Education-first framing
* Avoid direct-buy CTAs
* Keep main site as owned media hub
* Build email list
* Diversify monetization

Trust Risk

Affiliate monetization may undermine credibility.

Mitigation:

* Public methodology
* Clear disclosures
* Editorial score separate from commission
* Negative reviews allowed
* Non-affiliate vendors can rank highly

Source Risk

Reddit and other platforms may restrict data usage.

Mitigation:

* Use permitted APIs
* Treat social platforms as trend signals
* Avoid republishing private or personal content
* Avoid username exposure
* Store minimal necessary data

AI Hallucination Risk

AI may invent studies, overstate evidence, or misclassify claims.

Mitigation:

* Source-grounded generation
* Human review
* Evidence item database
* Citation requirements
* Automated hallucination checks
* No public claim without source link

Open Questions

1. What exact brand name and domain will be used?
2. Will the first website be WordPress, Ghost, or a custom headless build?
3. Which social platforms are launch priority?
4. Will video rendering be automated in MVP or manual at first?
5. Will premium access launch immediately or after traffic validation?
6. Which affiliate categories are acceptable at launch?
7. Will peptide vendors be included immediately or delayed until compliance review?
8. Who performs final medical/legal review?
9. Will content use a human avatar, faceless format, or AI-generated host?
10. What jurisdictions are targeted first?

Recommended MVP Decision

Launch as a faceless evidence-first media brand with:

* WordPress or Ghost for speed
* n8n for automation
* Postgres for structured data
* Mixpost for social scheduling
* Manual video editing at first
* Human approval required before publishing
* Ads, newsletter capture, and low-risk affiliate categories first
* Peptide vendor affiliate links only after compliance review

MVP Build Timeline

Week 1: Infrastructure

* Set up domain and hosting.
* Deploy n8n.
* Deploy Postgres.
* Deploy CMS.
* Deploy Mixpost.
* Create core database schema.
* Create admin review tables.
* Create first peptide records.

Week 2: Research and Claim Database

* Build source ingestion workflow.
* Build claim extraction workflow.
* Build evidence retrieval workflow.
* Create evidence grading rules.
* Populate first 10 peptide pages.
* Create first 30 claim records.

Week 3: Content Pipeline

* Generate first 30 short-form scripts.
* Generate captions and descriptions.
* Build article template.
* Build claim page template.
* Build disclosure system.
* Create review dashboard.
* Publish first batch of website pages.

Week 4: Publishing and Monetization

* Connect Mixpost.
* Schedule first social posts.
* Add ad placeholders.
* Add email capture.
* Add affiliate tracking.
* Create first lead magnet.
* Launch analytics dashboard.
* Review performance and iterate.

Launch Criteria

The product is ready to launch when:

1. At least 10 peptide pages are published.
2. At least 30 claim pages are published.
3. At least 10 short-form videos are ready.
4. Affiliate disclosure works on all monetized pages.
5. High-risk claim review gate is functional.
6. Admin can approve, reject, and edit claims.
7. Analytics are installed.
8. Email capture is live.
9. No page contains dosing instructions.
10. No page contains unsupported treatment claims.
11. Every public claim has a verdict and evidence grade.
12. Every public page has a last-reviewed date.

Final Product Thesis

Peptide Fact Checks wins by becoming the most trusted and most monetizable peptide fact-checking engine online.

The growth loop is:

Reddit/social trend
→ fact-check claim
→ viral short-form content
→ SEO claim page
→ email capture
→ affiliate/ad/premium monetization
→ analytics
→ more content

The defensibility comes from:

* Structured claim database
* Evidence grading methodology
* Fast trend detection
* Trustworthy negative content
* Public transparency
* Searchable archive
* Monetization separated from verdicts

The product should not try to be the loudest peptide hype account.

It should be the account people trust when the hype gets loud.
