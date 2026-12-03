/**
 * The daily brief — MVP+2.
 *
 * Once a day (or on demand) the CEO agent reads what the workforce did and
 * writes the founder a short plain-English brief in Soma's reporting shape:
 *
 *   Done / Next / Blocked / Need from you / By
 *
 * Facts come from the platform's own records (agent_runs, approvals and their
 * publish results, open admin_notifications). The model only words them; it is
 * told not to invent anything. If the model is unavailable the brief is still
 * produced from the facts deterministically, so the founder always gets one.
 *
 * Delivery: the dashboard (briefs table, migration 015) and Telegram, to every
 * chat enrolled as a broadcast admin for the company (`/register <code>`).
 *
 * Pure functions (prompt, parser, fallback, text rendering) are tested in
 * test/daily-brief.test.ts.
 */

import { randomUUID } from "crypto";
import { getAgentsByCompany, getCompany } from "./db";
import { createAgentRun, completeAgentRun, getRecentAgentRuns, type AgentRun } from "./agent-runs";
import { listApprovals, type Approval } from "./approvals";
import { createCompletion } from "./llm-router";
import { sendMessageForCompany } from "./telegram";

export const BRIEF_TIMEZONE = process.env.BRIEF_TIMEZONE ?? "Asia/Kolkata";

// ─── Types ─────────────────────────────────────────────────────────────────

export interface BriefSections {
  done: string[];
  next: string[];
  blocked: string[];
  needFromYou: string[];
  by: string[];
}

export interface DailyBrief {
  id: string;
  companyId: string;
  agentId?: string;
  runId?: string;
  forDate: string; // YYYY-MM-DD
  headline: string;
  sections: BriefSections;
  bodyText: string;
  llmRan: boolean;
  modelUsed?: string;
  telegramSentAt?: Date;
  telegramChatIds?: number[];
  createdAt: Date;
}

export interface BriefFacts {
  companyName: string;
  forDate: string;
  since: string;
  runs: Array<{ role: string; status: string; summary: string; when: string }>;
  pendingApprovals: Array<{ role: string; title: string; ageHours: number }>;
  decided: Array<{ role: string; title: string; status: string; note?: string; publish?: string }>;
  openAlerts: Array<{ severity: string; subject: string }>;
  agentsEnabled: number;
}

// ─── Dates ─────────────────────────────────────────────────────────────────

/** Calendar date (YYYY-MM-DD) in the brief timezone. */
export function localDate(d: Date, timeZone = BRIEF_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function humanDate(forDate: string, timeZone = BRIEF_TIMEZONE): string {
  const [y, m, d] = forDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { timeZone, weekday: "long", day: "numeric", month: "long" }).format(
    new Date(Date.UTC(y, m - 1, d, 12))
  );
}

// ─── Facts ─────────────────────────────────────────────────────────────────

type SqlTemplate = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown[]>;
async function getSql(): Promise<SqlTemplate | null> {
  if (!process.env.DATABASE_URL) return null;
  const mod = await import("./db-postgres");
  return ((mod as { sql?: unknown }).sql as SqlTemplate | undefined) ?? null;
}

function publishLabel(a: Approval): string | undefined {
  switch (a.publishStatus) {
    case "published":
      return a.publishRef?.mode === "now" ? "published via Typefully" : a.publishRef?.mode === "next-free-slot" ? "scheduled in Typefully" : "saved as a Typefully draft";
    case "manual":
      return "approved copy waiting to be posted by hand";
    case "failed":
      return `push to Typefully failed${a.publishError ? ` (${a.publishError})` : ""}`;
    case "pending":
      return "approved, push not attempted yet";
    default:
      return undefined;
  }
}

export async function gatherBriefFacts(companyId: string, now = new Date()): Promise<BriefFacts> {
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const company = await getCompany(companyId).catch(() => null);
  const agents = await getAgentsByCompany(companyId).catch(() => []);
  const runs = await getRecentAgentRuns(companyId, 60).catch(() => [] as AgentRun[]);
  const approvals = await listApprovals(companyId, { limit: 200 }).catch(() => [] as Approval[]);

  let openAlerts: BriefFacts["openAlerts"] = [];
  try {
    const sql = await getSql();
    if (sql) {
      const rows = (await sql`
        SELECT severity, subject FROM admin_notifications
        WHERE company_id = ${companyId} AND acknowledged_at IS NULL
        ORDER BY created_at DESC LIMIT 10
      `) as Array<{ severity: string; subject: string }>;
      openAlerts = rows.map((r) => ({ severity: r.severity, subject: r.subject }));
    }
  } catch {
    // alerts are optional
  }

  const fmtWhen = (d: Date) =>
    new Intl.DateTimeFormat("en-IN", { timeZone: BRIEF_TIMEZONE, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);

  return {
    companyName: company?.name ?? "the company",
    forDate: localDate(now),
    since: since.toISOString(),
    agentsEnabled: agents.filter((a) => a.status !== "disabled" && a.status !== "offline").length,
    runs: runs
      .filter((r) => r.startedAt >= since && r.triggerDetail !== "Daily brief")
      .map((r) => ({
        role: r.agentRole,
        status: r.status,
        summary: r.summary ?? r.errorDetail ?? (r.status === "running" ? "still running" : "no summary"),
        when: fmtWhen(r.startedAt),
      })),
    pendingApprovals: approvals
      .filter((a) => a.status === "pending")
      .map((a) => ({
        role: a.agentRole,
        title: a.title,
        ageHours: Math.max(0, Math.round((now.getTime() - a.createdAt.getTime()) / 3_600_000)),
      })),
    decided: approvals
      .filter((a) => a.status !== "pending" && a.decidedAt && a.decidedAt >= since)
      .map((a) => ({
        role: a.agentRole,
        title: a.title,
        status: a.status,
        note: a.decisionNote,
        publish: publishLabel(a),
      })),
    openAlerts,
  };
}

/** Facts as the model sees them. Pure. */
export function renderFacts(f: BriefFacts): string {
  const lines: string[] = [];
  lines.push(`Company: ${f.companyName}. Brief for ${f.forDate}. Covers the last 24 hours. Agents enabled: ${f.agentsEnabled}.`);
  lines.push("", "AGENT RUNS (last 24h):");
  lines.push(...(f.runs.length ? f.runs.map((r) => `- ${r.when} ${r.role}: [${r.status}] ${r.summary}`) : ["- none"]));
  lines.push("", "FOUNDER DECISIONS (last 24h):");
  lines.push(
    ...(f.decided.length
      ? f.decided.map((d) => `- ${d.status}: ${d.role} · ${d.title}${d.note ? ` — note: "${d.note}"` : ""}${d.publish ? ` — ${d.publish}` : ""}`)
      : ["- none"])
  );
  lines.push("", "WAITING FOR THE FOUNDER (pending approvals):");
  lines.push(...(f.pendingApprovals.length ? f.pendingApprovals.map((p) => `- ${p.role} · ${p.title} (waiting ${p.ageHours}h)`) : ["- none"]));
  lines.push("", "OPEN ALERTS:");
  lines.push(...(f.openAlerts.length ? f.openAlerts.map((a) => `- ${a.severity}: ${a.subject}`) : ["- none"]));
  return lines.join("\n");
}

// ─── Prompt + parser ───────────────────────────────────────────────────────

export function buildBriefPrompt(facts: BriefFacts): string {
  return [
    "Write today's brief for the founder from the facts below. Use ONLY these facts. Do not invent work, numbers, dates or outcomes. If a section has nothing, return an empty list for it.",
    "",
    renderFacts(facts),
    "",
    "Return ONLY a JSON object, no prose before or after, in exactly this shape:",
    `{"headline": "<one plain sentence, the single most useful thing to know>", "done": ["..."], "next": ["..."], "blocked": ["..."], "need_from_you": ["..."], "by": ["..."]}`,
    "Rules: plain English, simple everyday words, one short line per item, at most 5 items per section, no exclamation marks, Indian English spelling. 'need_from_you' lists only things that genuinely need the founder (pending approvals, failed pushes to retry, alerts). 'by' names when each next item should be done, e.g. 'Sunday Wit posts: today 18:00'. 'next' is what the agents will do next, phrased as proposals, since nothing external happens without the founder's yes.",
  ].join("\n");
}

function toLines(v: unknown, max = 5): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => String(x ?? "").trim())
    .filter((s) => s.length > 0)
    .slice(0, max);
}

/** Parse the model's JSON into sections. Pure. Returns null if unparseable. */
export function parseBriefSections(text: string): { headline: string; sections: BriefSections } | null {
  const raw = text.trim();
  const candidates = [raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")];
  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first !== -1 && last > first) candidates.push(raw.slice(first, last + 1));
  for (const c of candidates) {
    try {
      const obj = JSON.parse(c) as Record<string, unknown>;
      if (!obj || typeof obj !== "object") continue;
      const sections: BriefSections = {
        done: toLines(obj.done),
        next: toLines(obj.next),
        blocked: toLines(obj.blocked),
        needFromYou: toLines(obj.need_from_you ?? obj.needFromYou),
        by: toLines(obj.by),
      };
      const headline = String(obj.headline ?? "").trim();
      if (headline || Object.values(sections).some((s) => s.length > 0)) {
        return { headline: headline || "Today's brief.", sections };
      }
    } catch {
      // try next
    }
  }
  return null;
}

/** The brief we can always write without a model. Pure. */
export function deterministicBrief(f: BriefFacts): { headline: string; sections: BriefSections } {
  const doneRuns = f.runs.filter((r) => r.status === "completed" || r.status === "awaiting_approval");
  const failedRuns = f.runs.filter((r) => r.status === "failed");
  const done = [
    ...doneRuns.map((r) => `${r.role}: ${r.summary}`),
    ...f.decided.map((d) => `You ${d.status} ${d.role.toLowerCase()}'s "${d.title}"${d.publish ? `; ${d.publish}` : ""}.`),
  ].slice(0, 5);
  const needFromYou = [
    ...f.pendingApprovals.map((p) => `Decide on ${p.role.toLowerCase()}'s "${p.title}" (waiting ${p.ageHours}h).`),
    ...f.decided.filter((d) => d.publish?.startsWith("push to Typefully failed")).map((d) => `Retry the Typefully push for "${d.title}".`),
    ...f.openAlerts.map((a) => `${a.severity} alert: ${a.subject}`),
  ].slice(0, 5);
  const blocked = failedRuns.map((r) => `${r.role} run failed: ${r.summary}`).slice(0, 5);
  const next = f.pendingApprovals.length
    ? [`Once you decide the ${f.pendingApprovals.length} waiting draft${f.pendingApprovals.length === 1 ? "" : "s"}, approved X posts go to Typefully.`]
    : f.agentsEnabled > 0
      ? ["Run Marketing to draft the next set of posts."]
      : [];
  const by = next.length ? ["Today, after your decisions."] : [];
  const headline =
    f.pendingApprovals.length > 0
      ? `${f.pendingApprovals.length} draft${f.pendingApprovals.length === 1 ? "" : "s"} waiting for your decision; ${f.runs.length} agent run${f.runs.length === 1 ? "" : "s"} in the last 24 hours.`
      : f.runs.length > 0
        ? `${f.runs.length} agent run${f.runs.length === 1 ? "" : "s"} in the last 24 hours and nothing waiting on you.`
        : "Quiet day: no agent runs and nothing waiting on you.";
  return { headline, sections: { done, next, blocked, needFromYou, by } };
}

/** Plain text, exactly as sent to Telegram. Pure. */
export function renderBriefText(input: { companyName: string; forDate: string; headline: string; sections: BriefSections }): string {
  const sec = (title: string, items: string[]) => [`${title}`, ...(items.length ? items.map((i) => `• ${i}`) : ["• Nothing."]), ""];
  return [
    `${input.companyName} · Daily brief · ${humanDate(input.forDate)}`,
    "",
    input.headline,
    "",
    ...sec("DONE", input.sections.done),
    ...sec("NEXT", input.sections.next),
    ...sec("BLOCKED", input.sections.blocked),
    ...sec("NEED FROM YOU", input.sections.needFromYou),
    ...sec("BY", input.sections.by),
  ]
    .join("\n")
    .trimEnd();
}

// ─── Storage ───────────────────────────────────────────────────────────────

interface BriefRow {
  id: string;
  company_id: string;
  agent_id: string | null;
  run_id: string | null;
  for_date: string | Date;
  headline: string;
  sections: BriefSections;
  body_text: string;
  llm_ran: boolean;
  model_used: string | null;
  telegram_sent_at: Date | null;
  telegram_chat_ids: number[] | null;
  created_at: Date;
}

function mapBrief(r: BriefRow): DailyBrief {
  return {
    id: r.id,
    companyId: r.company_id,
    agentId: r.agent_id ?? undefined,
    runId: r.run_id ?? undefined,
    forDate: r.for_date instanceof Date ? localDate(r.for_date, "UTC") : String(r.for_date).slice(0, 10),
    headline: r.headline,
    sections: r.sections,
    bodyText: r.body_text,
    llmRan: r.llm_ran,
    modelUsed: r.model_used ?? undefined,
    telegramSentAt: r.telegram_sent_at ?? undefined,
    telegramChatIds: r.telegram_chat_ids ?? undefined,
    createdAt: r.created_at,
  };
}

export async function getLatestBrief(companyId: string): Promise<DailyBrief | null> {
  const sql = await getSql();
  if (!sql) return null;
  const rows = (await sql`
    SELECT * FROM briefs WHERE company_id = ${companyId}
    ORDER BY for_date DESC, created_at DESC LIMIT 1
  `) as BriefRow[];
  return rows[0] ? mapBrief(rows[0]) : null;
}

export async function getBriefForDate(companyId: string, forDate: string): Promise<DailyBrief | null> {
  const sql = await getSql();
  if (!sql) return null;
  const rows = (await sql`
    SELECT * FROM briefs WHERE company_id = ${companyId} AND for_date = ${forDate}::date LIMIT 1
  `) as BriefRow[];
  return rows[0] ? mapBrief(rows[0]) : null;
}

async function saveBrief(input: {
  companyId: string;
  agentId?: string;
  runId?: string;
  forDate: string;
  headline: string;
  sections: BriefSections;
  bodyText: string;
  facts: BriefFacts;
  llmRan: boolean;
  modelUsed?: string;
}): Promise<DailyBrief | null> {
  const sql = await getSql();
  if (!sql) return null;
  const id = `brief_${randomUUID()}`;
  const rows = (await sql`
    INSERT INTO briefs (id, company_id, agent_id, run_id, for_date, headline, sections, body_text, facts, llm_ran, model_used)
    VALUES (
      ${id}, ${input.companyId}, ${input.agentId ?? null}, ${input.runId ?? null}, ${input.forDate}::date,
      ${input.headline}, ${JSON.stringify(input.sections)}::jsonb, ${input.bodyText},
      ${JSON.stringify(input.facts)}::jsonb, ${input.llmRan}, ${input.modelUsed ?? null}
    )
    ON CONFLICT (company_id, for_date) DO UPDATE SET
      agent_id = EXCLUDED.agent_id,
      run_id = EXCLUDED.run_id,
      headline = EXCLUDED.headline,
      sections = EXCLUDED.sections,
      body_text = EXCLUDED.body_text,
      facts = EXCLUDED.facts,
      llm_ran = EXCLUDED.llm_ran,
      model_used = EXCLUDED.model_used,
      telegram_sent_at = NULL,
      telegram_chat_ids = NULL,
      created_at = NOW()
    RETURNING *
  `) as BriefRow[];
  return rows[0] ? mapBrief(rows[0]) : null;
}

// ─── Generation ────────────────────────────────────────────────────────────

export async function generateDailyBrief(
  companyId: string,
  opts: { triggeredBy: "user" | "cron"; now?: Date } = { triggeredBy: "user" }
): Promise<DailyBrief | null> {
  const now = opts.now ?? new Date();
  const agents = await getAgentsByCompany(companyId).catch(() => []);
  const ceo = agents.find((a) => a.role.toLowerCase() === "ceo") ?? agents[0];

  const facts = await gatherBriefFacts(companyId, now);

  const run = await createAgentRun({
    companyId,
    agentRole: ceo?.role ?? "CEO",
    agentId: ceo?.id,
    triggeredBy: opts.triggeredBy,
    triggerDetail: "Daily brief",
    input: { forDate: facts.forDate, runs: facts.runs.length, pending: facts.pendingApprovals.length, decided: facts.decided.length },
  }).catch(() => null);

  let headline: string;
  let sections: BriefSections;
  let llmRan = false;
  let modelUsed: string | undefined;
  let tokens: { input_tokens: number; output_tokens: number } | undefined;
  let provider: string | undefined;

  try {
    const system = [
      ceo?.system_prompt ??
        `You are the CEO coordinator for ${facts.companyName}. You write the founder a short daily brief in plain English using Done / Next / Blocked / Need from you / By.`,
      "",
      "## Company context",
      ceo?.company_context ?? "(none)",
      "",
      "You report facts recorded by the platform. You never invent work or claim something went out that did not.",
    ].join("\n");
    const completion = await createCompletion(companyId, {
      system,
      messages: [{ role: "user", content: buildBriefPrompt(facts) }],
      maxTokens: 1200,
    });
    modelUsed = completion.model;
    provider = completion.provider;
    tokens = completion.usage;
    const parsed = parseBriefSections(completion.text);
    if (parsed) {
      headline = parsed.headline;
      sections = parsed.sections;
      llmRan = true;
    } else {
      ({ headline, sections } = deterministicBrief(facts));
    }
  } catch (err) {
    console.warn("[daily-brief] model unavailable, using deterministic brief:", err instanceof Error ? err.message : err);
    ({ headline, sections } = deterministicBrief(facts));
  }

  const bodyText = renderBriefText({ companyName: facts.companyName, forDate: facts.forDate, headline, sections });

  const brief = await saveBrief({
    companyId,
    agentId: ceo?.id,
    runId: run?.id,
    forDate: facts.forDate,
    headline,
    sections,
    bodyText,
    facts,
    llmRan,
    modelUsed,
  });

  if (run) {
    await completeAgentRun(run.id, {
      status: "completed",
      output: { headline, sections, llmRan },
      modelUsed,
      provider,
      tokensIn: tokens?.input_tokens,
      tokensOut: tokens?.output_tokens,
      summary: `Daily brief for ${facts.forDate}: ${headline}`,
    }).catch(() => null);
  }

  return (
    brief ?? {
      id: `brief_${randomUUID()}`,
      companyId,
      agentId: ceo?.id,
      runId: run?.id ?? undefined,
      forDate: facts.forDate,
      headline,
      sections,
      bodyText,
      llmRan,
      modelUsed,
      createdAt: now,
    }
  );
}

// ─── Delivery ──────────────────────────────────────────────────────────────

/** Telegram chats enrolled as admins for this company (`/register <code>`). */
export async function listBriefRecipients(companyId: string): Promise<number[]> {
  const sql = await getSql();
  if (!sql) return [];
  try {
    const rows = (await sql`
      SELECT telegram_chat_id FROM broadcast_admins WHERE company_id = ${companyId}
    `) as Array<{ telegram_chat_id: string | number }>;
    return rows.map((r) => Number(r.telegram_chat_id)).filter((n) => Number.isFinite(n));
  } catch {
    return [];
  }
}

export async function deliverBriefTelegram(
  brief: DailyBrief
): Promise<{ sent: number; chatIds: number[]; reason?: string }> {
  const chatIds = await listBriefRecipients(brief.companyId);
  if (chatIds.length === 0) {
    return { sent: 0, chatIds: [], reason: "No Telegram recipient yet. Send /register <code> to the bot to receive the brief." };
  }
  const delivered: number[] = [];
  let lastError: string | undefined;
  for (const chatId of chatIds) {
    try {
      await sendMessageForCompany(brief.companyId, chatId, brief.bodyText);
      delivered.push(chatId);
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`[daily-brief] Telegram send to ${chatId} failed:`, lastError);
    }
  }
  if (delivered.length > 0) {
    const sql = await getSql();
    if (sql) {
      await sql`
        UPDATE briefs SET telegram_sent_at = NOW(), telegram_chat_ids = ${JSON.stringify(delivered)}::jsonb
        WHERE id = ${brief.id} AND company_id = ${brief.companyId}
      `.catch(() => null);
    }
  }
  return { sent: delivered.length, chatIds: delivered, reason: delivered.length === 0 ? lastError ?? "Telegram send failed" : undefined };
}
