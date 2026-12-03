-- 015_briefs.sql
-- MVP+2: the daily brief. Once a day the CEO agent reads what every agent did
-- (runs, approvals, publishes, open alerts) and writes the founder a short
-- plain-English brief: Done / Next / Blocked / Need from you / By.
--
-- One row per company per day (regenerating replaces it). The brief shows on
-- the dashboard and is delivered to the founder's Telegram (broadcast_admins).
--
-- Apply order: after 013_approvals.sql and 014_approvals_publish.sql.

CREATE TABLE IF NOT EXISTS briefs (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  /** The CEO agent that wrote it (null if the workspace has no CEO agent yet). */
  agent_id TEXT,
  /** The agent_runs row for the generation. */
  run_id TEXT,
  /** Local calendar date the brief is for (company timezone, default Asia/Kolkata). */
  for_date DATE NOT NULL,
  headline TEXT NOT NULL,
  /** { done: string[], next: string[], blocked: string[], needFromYou: string[], by: string[] } */
  sections JSONB NOT NULL,
  /** Plain-text rendering, exactly what was (or would be) sent to Telegram. */
  body_text TEXT NOT NULL,
  /** Snapshot of the facts the brief was written from, for audit. */
  facts JSONB,
  model_used TEXT,
  /** True when the model wrote it; false when we fell back to the deterministic rendering. */
  llm_ran BOOLEAN NOT NULL DEFAULT FALSE,
  telegram_sent_at TIMESTAMPTZ,
  telegram_chat_ids JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, for_date)
);

CREATE INDEX IF NOT EXISTS briefs_company_date_idx ON briefs(company_id, for_date DESC);

ALTER TABLE briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE briefs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS briefs_tenant_isolation ON briefs;
CREATE POLICY briefs_tenant_isolation ON briefs
  USING (company_id = public.current_company_id())
  WITH CHECK (company_id = public.current_company_id());
