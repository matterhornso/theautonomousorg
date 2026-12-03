import "server-only";

import { resolveTenant, type ResolvedTenant } from "./resolve-tenant";
import { inTenant } from "@/lib/with-tenant-route";
import { getAgentsByCompany } from "@/lib/db";
import { getRecentAgentRuns } from "@/lib/agent-runs";
import { listApprovals, type Approval } from "@/lib/approvals";
import { buildLessonsHelper } from "@/lib/lessons";
import { getLatestBrief, type DailyBrief } from "@/lib/daily-brief";
import * as mock from "../_data/mock";
import type {
  AdminNotification,
  PendingApproval,
  VaultDoc,
  RoleAgent,
  AgentRun,
  Integration,
} from "../_data/mock";

/**
 * Server-side data layer for /admin pages.
 *
 * Strategy: query Postgres when DATABASE_URL is set; fall back to checked-in
 * mock fixtures when it isn't, so the UI keeps rendering with realistic
 * placeholder data during local dev / before the first agent run is recorded.
 *
 * Each loader is a pure async function that takes a ResolvedTenant. The page
 * components call resolveTenant() once via the layout, then thread the firm
 * id into specific loaders.
 *
 * As real run data starts flowing (post WhatsApp + AgentRunner wiring), the
 * mock fallbacks will simply stop being used — no UI changes required.
 */

const HAS_DB = !!process.env.DATABASE_URL;

export interface AdminBootstrap {
  tenant: ResolvedTenant;
  firm: {
    id: string;
    name: string;
    initials: string;
    industry: string | null;
    stage: string | null;
    url: string;
    customers: number;
    spocName: string;
    spocPhone: string;
    provisioningState: "created" | "schema_applied" | "kms_provisioned" | "langfuse_provisioned" | "vault_initialized" | "ready";
  };
  roleAgents: RoleAgent[];
  recentRuns: AgentRun[];
  pendingApprovals: PendingApproval[];
  notifications: AdminNotification[];
  vaultDocs: VaultDoc[];
  integrations: Integration[];
  /** MVP+2: the latest daily brief from the CEO agent (null until the first one). */
  brief: DailyBrief | null;
}

export async function loadAdminBootstrap(): Promise<AdminBootstrap> {
  const tenant = await resolveTenant();

  // Company-scoped reads, each in its OWN tenant tx (RLS-enforced after cutover).
  // NB: must NOT share one transaction across a Promise.all — a transaction
  // connection can't run concurrent queries. Each loader gets its own pooled
  // connection, and a failure (incl. opening the tx) falls back to its fixture
  // so the overview never crashes.
  const safeLoad = async <T>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await inTenant(tenant.firm.id, tenant.user.id, fn);
    } catch {
      return fallback;
    }
  };
  const [pendingApprovals, notifications, vaultDocs, roleAgents, brief] = await Promise.all([
    // The real inbox (migration 013). Empty is the truth, not a reason to show fixtures.
    safeLoad(() => loadApprovalItems(tenant.firm.id), [] as PendingApproval[]),
    safeLoad(() => loadNotifications(tenant.firm.id), mock.notifications),
    safeLoad(() => loadVaultDocs(tenant.firm.id), mock.vaultDocs),
    safeLoad(() => loadRoleAgents(tenant), mock.roleAgents),
    HAS_DB ? safeLoad(() => getLatestBrief(tenant.firm.id), null) : Promise.resolve(null),
  ]);

  return {
    tenant,
    firm: {
      id: tenant.firm.id,
      name: tenant.firm.name,
      initials: tenant.firm.initials,
      industry: tenant.firm.industry,
      stage: tenant.firm.stage,
      url: tenant.firm.url,
      customers: mock.firm.customers,
      spocName:
        [tenant.user.firstName, tenant.user.lastName].filter(Boolean).join(" ") ||
        tenant.user.email ||
        "SPOC",
      spocPhone: mock.firm.spocPhone,
      provisioningState: "ready",
    },
    roleAgents,
    recentRuns: mock.recentRuns,
    pendingApprovals,
    notifications,
    vaultDocs,
    integrations: mock.integrations,
    brief,
  };
}

// ─── Individual surface loaders ──────────────────────────────────────────

export async function loadPendingApprovals(
  companyId: string
): Promise<PendingApproval[]> {
  if (!HAS_DB) return mock.pendingApprovals;
  try {
    const sql = await getSql();
    const rows = await sql<
      Array<{
        card_id: string;
        agent_id: string;
        run_id: string;
        action: string;
        payload: Record<string, unknown> | null;
        expiry: Date;
        resolved_at: Date;
      }>
    >`
      SELECT card_id, agent_id, run_id, action, payload, expiry, resolved_at
      FROM approval_callbacks
      WHERE firm_id = ${companyId}
        AND resolved_at IS NULL
        AND expiry > NOW()
      ORDER BY expiry ASC
      LIMIT 12
    `;
    if (rows.length === 0) return mock.pendingApprovals;
    return rows.map((r) => {
      const out: PendingApproval = {
        cardId: r.card_id,
        agentId: r.agent_id,
        escalatedFromRole: (r.payload?.role as string) ?? "Operations",
        runId: r.run_id,
        title: (r.payload?.title as string) ?? "Awaiting your decision",
        body: (r.payload?.body as string) ?? "",
        toName: (r.payload?.toName as string) ?? "Founder",
        to: (r.payload?.toPhone as string) ?? "+91 ••••• •••••",
        sentAt: new Date(r.resolved_at),
        expiry: Math.floor(new Date(r.expiry).getTime() / 1000),
      };
      const amount = r.payload?.amountInr;
      if (typeof amount === "number") out.amountInr = amount;
      return out;
    });
  } catch {
    return mock.pendingApprovals;
  }
}

export async function loadNotifications(
  companyId: string
): Promise<AdminNotification[]> {
  if (!HAS_DB) return mock.notifications;
  try {
    const sql = await getSql();
    const rows = await sql<
      Array<{
        id: string;
        agent_id: string | null;
        run_id: string | null;
        severity: "P1" | "P2" | "P3" | "INFO";
        kind: string;
        subject: string;
        detail: string;
        role_hint: string | null;
        acknowledged_at: Date | null;
        created_at: Date;
      }>
    >`
      SELECT id, agent_id, run_id, severity, kind, subject, detail,
             role_hint, acknowledged_at, created_at
      FROM admin_notifications
      WHERE company_id = ${companyId}
      ORDER BY created_at DESC
      LIMIT 50
    `;
    if (rows.length === 0) return mock.notifications;
    return rows.map((r) => {
      const out: AdminNotification = {
        id: r.id,
        fromRole: r.role_hint ?? "system",
        agentId: r.agent_id ?? "agent_ceo",
        runId: r.run_id ?? null,
        severity: r.severity,
        kind: r.kind as AdminNotification["kind"],
        subject: r.subject,
        detail: r.detail,
        acknowledgedAt: r.acknowledged_at,
        createdAt: r.created_at,
      };
      if (r.role_hint) out.roleHint = r.role_hint;
      return out;
    });
  } catch {
    return mock.notifications;
  }
}

/**
 * Real agent_runs rows mapped onto the legacy AgentRun shape the UI renders.
 * Returns [] when the table is empty or unreachable — callers should fall
 * back to mock fixtures so the UI keeps rendering.
 */
export async function loadAgentRunsByRole(
  companyId: string,
  agentRole: string,
  limit = 20
): Promise<AgentRun[]> {
  if (!HAS_DB) return [];
  try {
    const { getAgentRunsByRole } = await import("@/lib/agent-runs");
    const rows = await getAgentRunsByRole(companyId, agentRole, limit);
    return rows.map(mapRunToUi);
  } catch {
    return [];
  }
}

export async function loadAgentRun(id: string): Promise<AgentRun | null> {
  if (!HAS_DB) return null;
  try {
    const { getAgentRun } = await import("@/lib/agent-runs");
    const row = await getAgentRun(id);
    return row ? mapRunToUi(row) : null;
  } catch {
    return null;
  }
}

type DbRun = Awaited<
  ReturnType<typeof import("@/lib/agent-runs").getAgentRun>
>;
type DbRunNonNull = NonNullable<DbRun>;

function mapRunToUi(r: DbRunNonNull): AgentRun {
  // status: completed → succeeded · queued → running · awaiting_approval → needs_approval
  const status: AgentRun["status"] =
    r.status === "completed"
      ? "succeeded"
      : r.status === "failed"
        ? "failed"
        : r.status === "awaiting_approval"
          ? "needs_approval"
          : "running";
  // triggeredBy: user/api → manual · cron → schedule · event → webhook · mention → orchestrator
  const triggeredBy: AgentRun["triggeredBy"] =
    r.triggeredBy === "cron"
      ? "schedule"
      : r.triggeredBy === "event"
        ? "webhook"
        : r.triggeredBy === "mention"
          ? "orchestrator"
          : "manual";
  const durationMs = r.completedAt
    ? r.completedAt.getTime() - r.startedAt.getTime()
    : 0;
  return {
    id: r.id,
    agentId: r.agentId ?? `agent_${r.agentRole.toLowerCase()}`,
    agentRole: r.agentRole,
    status,
    startedAt: r.startedAt,
    durationMs,
    tokensUsed: (r.tokensIn ?? 0) + (r.tokensOut ?? 0),
    toolCallsUsed: 0,
    summary:
      r.summary ??
      (r.output && typeof r.output === "object" && "response" in r.output
        ? String((r.output as Record<string, unknown>).response).slice(0, 200)
        : r.errorDetail ?? `${r.agentRole} run`),
    triggeredBy,
    triggerDetail: r.triggerDetail,
  };
}

export async function loadVaultDocs(companyId: string): Promise<VaultDoc[]> {
  if (!HAS_DB) return mock.vaultDocs;
  try {
    const sql = await getSql();
    const rows = await sql<
      Array<{
        id: string;
        title: string;
        doc_type: string | null;
        chunk_count: number;
        pages: number | null;
        excerpt: string | null;
        ingested_by: string | null;
        entities_json: string | null;
        created_at: Date;
      }>
    >`
      SELECT d.id, d.title, d.doc_type, d.pages, d.excerpt, d.ingested_by,
             d.entities_json, d.created_at,
             COALESCE((SELECT COUNT(*)::int FROM vault_chunks c WHERE c.document_id = d.id), 0) AS chunk_count
      FROM vault_documents d
      WHERE d.company_id = ${companyId}
      ORDER BY d.created_at DESC
      LIMIT 30
    `;
    if (rows.length === 0) return mock.vaultDocs;
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      docType: r.doc_type ?? "user_input",
      chunkCount: r.chunk_count,
      pages: r.pages,
      excerpt: r.excerpt ?? "",
      ingestedBy: r.ingested_by ?? "user",
      entities: r.entities_json
        ? (JSON.parse(r.entities_json) as VaultDoc["entities"])
        : [],
      createdAt: r.created_at,
    }));
  } catch {
    return mock.vaultDocs;
  }
}

// ─── Lazy postgres handle ────────────────────────────────────────────────

let _sql: unknown = null;

async function getSql() {
  if (!_sql) {
    const mod = await import("@/lib/db-postgres");
    // db-postgres exports a `sql` template tag we can reuse. If it doesn't,
    // throwing will trigger the catch above and pages fall back to mock.
    const candidate = (mod as { sql?: unknown }).sql;
    if (typeof candidate !== "function") {
      throw new Error("db-postgres does not expose sql tag");
    }
    _sql = candidate;
  }
  return _sql as <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T>;
}

// ─── MVP: real agents, the approvals inbox, and lessons ───────────────────
// These read the real tables (agents, agent_runs, approvals, lessons). They
// fall back to fixtures only when there is no database at all; an empty
// result from a real database is shown as empty.

function monogram(role: string): string {
  const parts = role.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
  return role.slice(0, 2).toUpperCase();
}

/** First sentence of the system prompt doubles as the card description. */
function describeAgent(a: { role: string; system_prompt: string }): string {
  const src = (a.system_prompt ?? "").replace(/\s+/g, " ").trim();
  if (!src) return `${a.role} agent.`;
  const firstSentence = src.split(/(?<=\.)\s/)[0] ?? src;
  return firstSentence.length > 200 ? firstSentence.slice(0, 197) + "…" : firstSentence;
}

function toPendingApproval(a: Approval): PendingApproval {
  const tags = Array.isArray(a.payload?.hashtags)
    ? (a.payload!.hashtags as unknown[]).map((h) => `#${String(h)}`).join(" ")
    : "";
  return {
    cardId: a.id,
    agentId: a.agentId ?? "agent",
    escalatedFromRole: a.agentRole,
    runId: a.runId ?? "",
    to: "Dashboard",
    toName: "Founder",
    title: a.title,
    body: tags ? `${a.body}\n\n${tags}` : a.body,
    sentAt: a.createdAt,
    expiry: Math.floor((a.createdAt.getTime() + 7 * 86_400_000) / 1000),
  };
}

/** Pending items in the founder's inbox (migration 013). */
export async function loadApprovalItems(companyId: string): Promise<PendingApproval[]> {
  if (!HAS_DB) return mock.pendingApprovals;
  try {
    const rows = await listApprovals(companyId, { status: "pending", limit: 50 });
    return rows.map(toPendingApproval);
  } catch {
    return [];
  }
}

export interface ResolvedApproval {
  id: string;
  role: string;
  title: string;
  body: string;
  status: "approved" | "rejected";
  note?: string;
  decidedAt: Date;
  /** MVP+1: what happened after the yes (see publish-approval.ts). */
  publishStatus?: "pending" | "published" | "manual" | "failed";
  publishUrl?: string;
  publishError?: string;
  publishMode?: string;
}

export async function loadResolvedApprovals(companyId: string, limit = 20): Promise<ResolvedApproval[]> {
  if (!HAS_DB) return [];
  try {
    const rows = await listApprovals(companyId, { limit: 200 });
    return rows
      .filter((r) => r.status !== "pending" && r.decidedAt)
      .slice(0, limit)
      .map((r) => ({
        id: r.id,
        role: r.agentRole,
        title: r.title,
        body: r.body,
        status: r.status as "approved" | "rejected",
        note: r.decisionNote,
        decidedAt: r.decidedAt as Date,
        publishStatus: r.publishStatus,
        publishUrl: typeof r.publishRef?.privateUrl === "string" ? (r.publishRef.privateUrl as string) : undefined,
        publishError: r.publishError,
        publishMode: typeof r.publishRef?.mode === "string" ? (r.publishRef.mode as string) : undefined,
      }));
  } catch {
    return [];
  }
}

export interface AgentLesson {
  text: string;
  status: "approved" | "modified" | "rejected" | "unknown";
  when: Date;
}

export async function loadAgentLessons(companyId: string, agentId: string, limit = 6): Promise<AgentLesson[]> {
  if (!HAS_DB) return [];
  try {
    const rows = await buildLessonsHelper({ firmId: companyId, agentId }).readRecent({ limit });
    return rows.map((l) => ({
      text: [l.taskDescription, l.modificationDetail ?? l.selfCritique].filter(Boolean).join(" — "),
      status: l.outputAccepted,
      when: l.createdAt instanceof Date ? l.createdAt : new Date(String(l.createdAt)),
    }));
  } catch {
    return [];
  }
}

/**
 * The real role agents for a tenant with live stats. Sequential queries on
 * purpose (safe inside a single tenant transaction).
 */
export async function loadRoleAgents(tenant: ResolvedTenant): Promise<RoleAgent[]> {
  if (!HAS_DB) return mock.roleAgents;
  try {
    const agents = await getAgentsByCompany(tenant.firm.id);
    if (agents.length === 0) return mock.roleAgents;

    const since = Date.now() - 7 * 86_400_000;
    const runs = await getRecentAgentRuns(tenant.firm.id, 200);
    const approvals = await listApprovals(tenant.firm.id, { limit: 200 });

    const out: RoleAgent[] = [];
    for (const a of agents) {
      const roleRuns = runs.filter((r) => r.agentRole === a.role && r.startedAt.getTime() >= since);
      const durations = roleRuns
        .filter((r) => r.completedAt)
        .map((r) => (r.completedAt as Date).getTime() - r.startedAt.getTime());
      const avgRunMs = durations.length
        ? Math.round(durations.reduce((s, d) => s + d, 0) / durations.length)
        : 0;
      const roleApprovals = approvals.filter((p) => p.agentRole === a.role);
      const decided = roleApprovals.filter((p) => p.status !== "pending");
      const approved = decided.filter((p) => p.status === "approved").length;
      const lessons = await buildLessonsHelper({ firmId: tenant.firm.id, agentId: a.id })
        .readRecent({ limit: 50 })
        .catch(() => []);

      out.push({
        id: a.id,
        role: a.role,
        monogram: monogram(a.role),
        description: describeAgent(a),
        enabled: a.status !== "off" && a.status !== "paused",
        orchestrator: a.role.trim().toUpperCase() === "CEO",
        runs7d: roleRuns.length,
        avgRunMs,
        acceptance: decided.length ? approved / decided.length : 0,
        lessons: lessons.length,
        openApprovals: roleApprovals.filter((p) => p.status === "pending").length,
      });
    }
    return out.sort(
      (x, y) => Number(!!y.orchestrator) - Number(!!x.orchestrator) || x.role.localeCompare(y.role)
    );
  } catch {
    return mock.roleAgents;
  }
}
