/**
 * One run path for every role.
 *
 * Used by the Run button (/api/agents/[id]/run) and by MCP (`run_agent`).
 *   1. Build the agent's context pack (standard spec + tenant brain).
 *   2. Ask the workspace's model for work.
 *        - Marketing, when the task is about posts: the social-draft format,
 *          each post becoming a `social_post` approval (executed by Typefully
 *          after the founder's yes).
 *        - Everything else: reviewable work items. Items that need a decision
 *          become approvals (`proposal`, `draft`, `question`); findings stay
 *          in the run output.
 *   3. Persist the run; return what was created.
 *
 * Nothing here publishes, sends or spends.
 */

import type { Agent } from "./types";
import type { AgentRunTrigger } from "./agent-runs";
import { buildContextPack, systemPromptFromPack, type ContextPack } from "./agent-context";
import { specForAgentRole } from "./standard-agents";
import { buildDraftJobPrompt, parseDraftBatch } from "./social-drafts";

export type WorkItemKind = "proposal" | "draft" | "finding" | "question";

export interface WorkItem {
  kind: WorkItemKind;
  title: string;
  body: string;
  needsApproval: boolean;
}

export interface WorkBatch {
  summary: string;
  items: WorkItem[];
}

const KINDS: WorkItemKind[] = ["proposal", "draft", "finding", "question"];

/** Prompt for the generic (non-social) work format. */
export function buildWorkPrompt(task: string, maxItems = 8): string {
  return [
    `Task: ${task}`,
    "",
    `Return JSON only, no prose, in this exact shape with at most ${maxItems} items:`,
    `{"summary": "<one line on what you did>", "items": [{"kind": "proposal|draft|finding|question", "title": "<short>", "body": "<the full work product, plain text>", "needs_approval": true|false}]}`,
    "",
    "Rules:",
    "- `proposal`: a plan, price, purchase, message or change that needs the founder's yes (needs_approval true).",
    "- `draft`: copy or a document the founder reviews before use (needs_approval true).",
    "- `finding`: a fact, status or discrepancy you observed, with evidence (needs_approval false).",
    "- `question`: something you must know before you can proceed (needs_approval true).",
    "- Use only facts from your context. Where a fact is missing, make it a `question`, not a guess.",
  ].join("\n");
}

function extractJson(text: string): string | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1]! : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  return candidate.slice(start, end + 1);
}

/** Lenient parser for the work format. Never throws; falls back to one finding. */
export function parseWorkItems(text: string, maxItems = 8): WorkBatch {
  const raw = extractJson(text);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { summary?: unknown; items?: unknown };
      const items: WorkItem[] = [];
      if (Array.isArray(parsed.items)) {
        for (const it of parsed.items.slice(0, maxItems)) {
          if (!it || typeof it !== "object") continue;
          const o = it as Record<string, unknown>;
          const kind = KINDS.includes(o.kind as WorkItemKind) ? (o.kind as WorkItemKind) : "finding";
          const title = String(o.title ?? "").trim().slice(0, 200);
          const body = String(o.body ?? "").trim().slice(0, 8000);
          if (!title && !body) continue;
          const needsApproval =
            typeof o.needs_approval === "boolean"
              ? o.needs_approval
              : typeof o.needsApproval === "boolean"
                ? o.needsApproval
                : kind !== "finding";
          items.push({ kind, title: title || body.slice(0, 80), body, needsApproval });
        }
      }
      const summary = String(parsed.summary ?? "").trim().slice(0, 300);
      if (items.length || summary) {
        return { summary: summary || `${items.length} item${items.length === 1 ? "" : "s"}`, items };
      }
    } catch {
      // fall through
    }
  }
  const body = text.trim().slice(0, 8000);
  return {
    summary: "Unstructured response recorded as a finding",
    items: body ? [{ kind: "finding", title: body.split("\n")[0]!.slice(0, 80), body, needsApproval: false }] : [],
  };
}

const SOCIAL_HINT = /\b(post|posts|social|tweet|tweets|instagram|caption|captions|x\b|linkedin|thread|content calendar)\b/i;

export function isSocialDraftTask(spec: { slug: string } | undefined, task: string | undefined): boolean {
  if (spec?.slug !== "marketing") return false;
  if (!task) return true;
  return SOCIAL_HINT.test(task);
}

// ─── The run ───────────────────────────────────────────────────────────────

export interface RunAgentInput {
  companyId: string;
  agent: Agent;
  task?: string;
  /** Number of posts for social drafting (1..10). */
  count?: number;
  triggeredBy: AgentRunTrigger;
  triggerDetail: string;
}

export interface RunAgentResult {
  runId: string | null;
  status: "completed" | "awaiting_approval" | "failed";
  summary: string;
  model?: string;
  approvals: Array<{ id: string; kind: string; title: string }>;
  findings: Array<{ title: string; body: string }>;
  error?: string;
}

/** Everything the run touches, injectable for tests. */
export interface RunAgentDeps {
  loadPack(companyId: string, agent: Agent): Promise<ContextPack>;
  complete(companyId: string, req: { system: string; prompt: string; maxTokens: number }): Promise<{
    text: string;
    model: string;
    provider: string;
    usage: { input_tokens: number; output_tokens: number };
  }>;
  createRun(input: {
    companyId: string;
    agentRole: string;
    agentId: string;
    triggeredBy: AgentRunTrigger;
    triggerDetail: string;
    input: Record<string, unknown>;
  }): Promise<{ id: string } | null>;
  completeRun(
    id: string,
    data: {
      status: "completed" | "awaiting_approval" | "failed";
      output?: Record<string, unknown>;
      modelUsed?: string;
      provider?: string;
      tokensIn?: number;
      tokensOut?: number;
      summary?: string;
      errorDetail?: string;
    }
  ): Promise<unknown>;
  createApprovals(
    items: Array<{
      companyId: string;
      agentId: string;
      agentRole: string;
      runId?: string;
      kind: string;
      title: string;
      body: string;
      payload?: Record<string, unknown>;
    }>
  ): Promise<Array<{ id: string; kind: string; title: string }>>;
}

export async function runAgentJob(input: RunAgentInput, deps: RunAgentDeps): Promise<RunAgentResult> {
  const { companyId, agent } = input;
  const spec = specForAgentRole(agent.role);
  const task = (input.task ?? spec?.defaultTask ?? "Do this role's most useful work for today.").toString().slice(0, 2000);
  const count = Math.min(Math.max(Number(input.count) || 5, 1), 10);
  const social = isSocialDraftTask(spec, input.task);

  const pack = await deps.loadPack(companyId, agent);
  const system = systemPromptFromPack(pack);

  const run = await deps.createRun({
    companyId,
    agentRole: agent.role,
    agentId: agent.id,
    triggeredBy: input.triggeredBy,
    triggerDetail: input.triggerDetail,
    input: { task, count, mode: social ? "social_drafts" : "work_items" },
  });

  try {
    const completion = await deps.complete(companyId, {
      system,
      prompt: social ? buildDraftJobPrompt(task, count) : buildWorkPrompt(task),
      maxTokens: 2400,
    });

    let approvals: Array<{ id: string; kind: string; title: string }> = [];
    let findings: Array<{ title: string; body: string }> = [];
    let summary: string;
    let output: Record<string, unknown>;

    if (social) {
      const batch = parseDraftBatch(completion.text);
      approvals = await deps.createApprovals(
        batch.posts.map((p, i) => ({
          companyId,
          agentId: agent.id,
          agentRole: agent.role,
          runId: run?.id,
          kind: "social_post",
          title: `${p.channel === "x" ? "X" : p.channel === "linkedin" ? "LinkedIn" : "Instagram"} post ${i + 1} of ${batch.posts.length}`,
          body: p.text,
          payload: { channel: p.channel, hashtags: p.hashtags },
        }))
      );
      summary = `${batch.posts.length} draft post${batch.posts.length === 1 ? "" : "s"} sent to approvals — ${batch.summary}`;
      output = { summary: batch.summary, posts: batch.posts, raw: completion.text };
    } else {
      const batch = parseWorkItems(completion.text);
      const toApprove = batch.items.filter((i) => i.needsApproval);
      findings = batch.items.filter((i) => !i.needsApproval).map(({ title, body }) => ({ title, body }));
      approvals = await deps.createApprovals(
        toApprove.map((i) => ({
          companyId,
          agentId: agent.id,
          agentRole: agent.role,
          runId: run?.id,
          kind: i.kind,
          title: i.title,
          body: i.body,
          payload: { source: "run_agent" },
        }))
      );
      summary = `${batch.summary} — ${approvals.length} for your decision, ${findings.length} finding${findings.length === 1 ? "" : "s"}`;
      output = { summary: batch.summary, items: batch.items, raw: completion.text };
    }

    const status = approvals.length > 0 ? "awaiting_approval" : "completed";
    if (run) {
      await deps.completeRun(run.id, {
        status,
        output,
        modelUsed: completion.model,
        provider: completion.provider,
        tokensIn: completion.usage.input_tokens,
        tokensOut: completion.usage.output_tokens,
        summary,
      });
    }
    return { runId: run?.id ?? null, status, summary, model: completion.model, approvals, findings };
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    if (run) {
      await deps
        .completeRun(run.id, { status: "failed", errorDetail: message, summary: "Run failed before producing work" })
        .catch(() => {});
    }
    return { runId: run?.id ?? null, status: "failed", summary: "Run failed", approvals: [], findings: [], error: message };
  }
}

// ─── Default wiring (real DB + model) ──────────────────────────────────────

export async function loadContextPack(companyId: string, agent: Agent): Promise<ContextPack> {
  const [{ getCompany, getMemory, getAgentsByCompany, getUserApiKeys }, { buildLessonsHelper }, { listApprovals }, { getAgentRunsByRole }] =
    await Promise.all([import("./db"), import("./lessons"), import("./approvals"), import("./agent-runs")]);
  const now = new Date();
  const safe = async <T,>(p: Promise<T>, fallback: T): Promise<T> => p.catch(() => fallback);

  const company = (await safe(getCompany(companyId), undefined)) ?? { id: companyId, name: "the company", url: null, industry: null, description: null };
  const memory = await safe(getMemory(agent.id), []);
  const lessons = await safe(buildLessonsHelper({ firmId: companyId, agentId: agent.id }).readRecent({ limit: 8 }), []);
  const pending = (await safe(listApprovals(companyId, { status: "pending", limit: 100 }), [])).filter(
    (a) => a.agentId === agent.id || a.agentRole === agent.role
  );
  const runs = await safe(getAgentRunsByRole(companyId, agent.role, 5), []);
  const keys = await safe(getUserApiKeys(companyId), [] as Array<{ service_name: string }>);
  const teammates = await safe(getAgentsByCompany(companyId), []);

  return buildContextPack({
    company: { id: company.id, name: company.name, url: company.url, industry: company.industry, description: company.description },
    agent: { id: agent.id, role: agent.role, systemPrompt: agent.system_prompt, companyContext: agent.company_context, status: agent.status },
    spec: specForAgentRole(agent.role),
    memory: memory.map((m) => ({ key: m.key, value: m.value })),
    lessons: lessons.map((l) => ({
      taskDescription: l.taskDescription,
      outputAccepted: l.outputAccepted,
      modificationDetail: l.modificationDetail,
      selfCritique: l.selfCritique,
    })),
    pendingApprovals: pending.map((a) => ({
      id: a.id,
      kind: a.kind,
      title: a.title,
      ageHours: Math.round((now.getTime() - new Date(a.createdAt).getTime()) / 36e5),
    })),
    recentRuns: runs.map((r) => ({ id: r.id, status: r.status, summary: r.summary, startedAt: new Date(r.startedAt) })),
    connectedServices: keys.map((k) => k.service_name),
    teammates: teammates.map((t) => ({ role: t.role, status: t.status })),
    now,
  });
}

export async function defaultRunDeps(): Promise<RunAgentDeps> {
  const [{ createCompletion }, { createAgentRun, completeAgentRun }, { createApprovals }] = await Promise.all([
    import("./llm-router"),
    import("./agent-runs"),
    import("./approvals"),
  ]);
  return {
    loadPack: loadContextPack,
    complete: (companyId, req) =>
      createCompletion(companyId, { system: req.system, messages: [{ role: "user", content: req.prompt }], maxTokens: req.maxTokens }),
    createRun: createAgentRun,
    completeRun: completeAgentRun,
    createApprovals: async (items) => (await createApprovals(items)).map((a) => ({ id: a.id, kind: a.kind, title: a.title })),
  };
}
