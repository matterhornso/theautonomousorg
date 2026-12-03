-- 013_approvals.sql
-- The founder's approvals inbox: PENDING items an agent proposes that need a
-- human yes/no before anything external happens (publish, send, spend, deploy).
--
-- Why a new table: `approval_callbacks` (003) is a DECISION LOG — its
-- `resolved_at` is NOT NULL DEFAULT NOW(), so a pending item can never exist
-- in it (the inbox query filtered `resolved_at IS NULL`, which never matched).
-- This table models the actual lifecycle: pending → approved | rejected.
--
-- Apply order: after 001 (RLS helpers) and 008 (agent_runs).

CREATE TABLE IF NOT EXISTS approvals (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  /** Concrete agent that proposed it (may be null for ad-hoc). */
  agent_id TEXT,
  /** Denormalised role for list views. */
  agent_role TEXT NOT NULL,
  /** The agent_runs row that produced it. */
  run_id TEXT,
  /** What kind of thing is being approved: 'social_post' | 'email' | 'shopify_change' | 'spend' | ... */
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  /** Kind-specific data, e.g. { channel: 'instagram', hashtags: [...] }. */
  payload JSONB,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  /** Founder's note on the decision (why rejected, what to change). Feeds lessons. */
  decision_note TEXT,
  decided_by TEXT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS approvals_company_status_idx
  ON approvals(company_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS approvals_run_idx ON approvals(run_id);

ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS approvals_tenant_isolation ON approvals;
CREATE POLICY approvals_tenant_isolation ON approvals
  USING (company_id = public.current_company_id())
  WITH CHECK (company_id = public.current_company_id());
