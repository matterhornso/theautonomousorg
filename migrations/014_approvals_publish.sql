-- 014_approvals_publish.sql
-- MVP+1: an approved item can now be EXECUTED (first case: an approved social
-- post is pushed to Typefully). These columns record what happened after the
-- founder's yes, separately from the decision itself, so a failed push never
-- un-approves anything and can be retried.
--
--   publish_status:
--     NULL        — nothing to execute (rejected, or kind has no executor)
--     'pending'   — approved, execution not attempted yet
--     'published' — handed to the external tool (publish_ref has the details)
--     'manual'    — approved, but no connected tool can post this channel
--                   (e.g. Instagram: Typefully has no Instagram channel), so the
--                   founder posts the approved copy by hand
--     'failed'    — the external call failed; publish_error says why; retryable
--
-- Apply order: after 013_approvals.sql.

ALTER TABLE approvals
  ADD COLUMN IF NOT EXISTS publish_status TEXT
    CHECK (publish_status IN ('pending', 'published', 'manual', 'failed')),
  ADD COLUMN IF NOT EXISTS publish_ref JSONB,
  ADD COLUMN IF NOT EXISTS publish_error TEXT,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS approvals_publish_status_idx
  ON approvals(company_id, publish_status)
  WHERE publish_status IN ('pending', 'failed');
