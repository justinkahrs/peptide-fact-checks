ALTER TABLE claim_sources DROP CONSTRAINT IF EXISTS claim_sources_pkey;
ALTER TABLE claim_sources ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid();
UPDATE claim_sources SET id = gen_random_uuid() WHERE id IS NULL;
ALTER TABLE claim_sources ALTER COLUMN id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'claim_sources_pkey'
      AND conrelid = 'claim_sources'::regclass
  ) THEN
    ALTER TABLE claim_sources ADD CONSTRAINT claim_sources_pkey PRIMARY KEY (id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'claim_sources_claim_id_source_id_key'
      AND conrelid = 'claim_sources'::regclass
  ) THEN
    ALTER TABLE claim_sources ADD CONSTRAINT claim_sources_claim_id_source_id_key UNIQUE (claim_id, source_id);
  END IF;
END $$;

ALTER TABLE claim_evidence DROP CONSTRAINT IF EXISTS claim_evidence_pkey;
ALTER TABLE claim_evidence ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid();
UPDATE claim_evidence SET id = gen_random_uuid() WHERE id IS NULL;
ALTER TABLE claim_evidence ALTER COLUMN id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'claim_evidence_pkey'
      AND conrelid = 'claim_evidence'::regclass
  ) THEN
    ALTER TABLE claim_evidence ADD CONSTRAINT claim_evidence_pkey PRIMARY KEY (id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'claim_evidence_claim_id_evidence_item_id_key'
      AND conrelid = 'claim_evidence'::regclass
  ) THEN
    ALTER TABLE claim_evidence ADD CONSTRAINT claim_evidence_claim_id_evidence_item_id_key UNIQUE (claim_id, evidence_item_id);
  END IF;
END $$;

