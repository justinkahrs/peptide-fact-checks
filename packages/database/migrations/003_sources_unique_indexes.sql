DROP INDEX IF EXISTS sources_canonical_url_unique;
DROP INDEX IF EXISTS sources_content_hash_unique;

CREATE UNIQUE INDEX IF NOT EXISTS sources_canonical_url_unique ON sources (canonical_url);
CREATE UNIQUE INDEX IF NOT EXISTS sources_content_hash_unique ON sources (content_hash);
