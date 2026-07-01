# Directus Setup

Directus is configured as an admin surface over the Postgres application tables. The application owns the schema through SQL migrations; Directus introspects those tables and provides CRUD/review views.

## Recommended Roles

- Owner: full access.
- Editor: edit and approve claims/content, publish public pages.
- Research Reviewer: edit claims, evidence, grades, and reviewer notes; no publish action.
- Affiliate Manager: manage vendors and affiliate placements; cannot change editorial grade.
- Contributor: create source submissions and drafts; no approval or publish rights.

## Collection Notes

- Use `review_queue` as the main review dashboard.
- Use `claims`, `evidence_items`, `claim_evidence`, and `grade_history` for research review.
- Use `content_drafts`, `content_assets`, and `social_posts` for publishing review.
- Use `vendors`, `vendor_snapshots`, `affiliate_placements`, and `affiliate_clicks` for monetization review.

## Hard Gates

The database enforces the most important gates, independent of Directus permissions:

- Published claims require grade, verdict, approval timestamp, reviewer, and last-reviewed date.
- High-risk claims cannot publish without explicit approval.
- Affiliate placements require disclosure text before activation.
- Published content requiring disclosure cannot move to scheduled/published without disclosure text.

