/**
 * Approvals — the founder's inbox of things agents propose that need a human
 * yes/no before anything external happens. Table from migration 013.
 *
 * Postgres-only; without DATABASE_URL every function returns null/[] so the
 * admin pages keep rendering (same graceful pattern as agent-runs.ts).
 */

import { randomUUID } from "crypto";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface Approval {
  id: string;
  companyId: string;
  agentId?: string;
  agentRole: string;
  runId?: string;
  kind: string;
  title: string;
  body: string;
  payload?: Record<string, unknown>;
  status: ApprovalStatus;
  decisionNote?: string;
  decidedBy?: string;
  decidedAt?: Date;
  createdAt: Date;
}

interface ApprovalRow {
  id: string;
  company_id: string;
  agent_id: string | null;
  agent_role: string;
  run_id: string | null;
  kind: string;
  title: string;
  body: string;
  payload: Record<string, unknown> | null;
  status: ApprovalStatus;
  decision_note: string | null;
  decided_by: string | null;
  decided_at: Date | null;
  created_at: Date;
}

function mapRow(r: ApprovalRow): Approval {
  return {
    id: r.id,
    companyId: r.company_id,
    agentId: r.agent_id ?? undefined,
    agentRole: r.agent_role,
    runId: r.run_id ?? undefined,
    kind: r.kind,
    title: r.title,
    body: r.body,
    payload: r.payload ?? undefined,
    status: r.status,
    decisionNote: r.decision_note ?? undefined,
    decidedBy: r.decided_by ?? undefined,
    decidedAt: r.decided_at ?? undefined,
    createdAt: r.created_at,
  };
}

type SqlTemplate = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown[]>;

async function getSql(): Promise<SqlTemplate | null> {
  const mod = await import("./db-postgres");
  return ((mod as { sql?: unknown }).sql as SqlTemplate | undefined) ?? null;
}

export async function createApprovals(
  items: Array<{
    companyId: string;
    agentId?: string;
    agentRole: string;
    runId?: string;
    kind: string;
    title: string;
    body: string;
    payload?: Record<string, unknown>;
  }>
): Promise<Approval[]> {
  const sql = await getSql();
  if (!sql || items.length === 0) return [];
  const out: Approval[] = [];
  for (const it of items) {
    const id = `apr_${randomUUID()}`;
    const rows = (await sql`
      INSERT INTO approvals
        (id, company_id, agent_id, agent_role, run_id, kind, title, body, payload)
      VALUES (
        ${id}, ${it.companyId}, ${it.agentId ?? null}, ${it.agentRole},
        ${it.runId ?? null}, ${it.kind}, ${it.title}, ${it.body},
        ${it.payload ? JSON.stringify(it.payload) : null}::jsonb
      )
      RETURNING *
    `) as ApprovalRow[];
    if (rows[0]) out.push(mapRow(rows[0]));
  }
  return out;
}

export async function listApprovals(
  companyId: string,
  opts: { status?: ApprovalStatus; limit?: number } = {}
): Promise<Approval[]> {
  const sql = await getSql();
  if (!sql) return [];
  const limit = opts.limit ?? 50;
  const rows = (opts.status
    ? await sql`
        SELECT * FROM approvals
        WHERE company_id = ${companyId} AND status = ${opts.status}
        ORDER BY created_at DESC LIMIT ${limit}`
    : await sql`
        SELECT * FROM approvals
        WHERE company_id = ${companyId}
        ORDER BY created_at DESC LIMIT ${limit}`) as ApprovalRow[];
  return rows.map(mapRow);
}

export async function getApproval(id: string): Promise<Approval | null> {
  const sql = await getSql();
  if (!sql) return null;
  const rows = (await sql`SELECT * FROM approvals WHERE id = ${id}`) as ApprovalRow[];
  return rows[0] ? mapRow(rows[0]) : null;
}

/**
 * Record the founder's decision. Scoped by company_id so a caller can never
 * decide another tenant's item even with a guessed id. Only pending items
 * can be decided (re-deciding is a no-op that returns null).
 */
export async function decideApproval(input: {
  id: string;
  companyId: string;
  decision: "approved" | "rejected";
  note?: string;
  decidedBy: string;
}): Promise<Approval | null> {
  const sql = await getSql();
  if (!sql) return null;
  const rows = (await sql`
    UPDATE approvals SET
      status = ${input.decision},
      decision_note = ${input.note ?? null},
      decided_by = ${input.decidedBy},
      decided_at = NOW()
    WHERE id = ${input.id}
      AND company_id = ${input.companyId}
      AND status = 'pending'
    RETURNING *
  `) as ApprovalRow[];
  return rows[0] ? mapRow(rows[0]) : null;
}
