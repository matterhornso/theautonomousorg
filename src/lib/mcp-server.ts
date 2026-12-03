/**
 * The Autonomous as an MCP server.
 *
 * One server per request, scoped to one workspace by the API key that
 * authenticated it (see /api/mcp/route.ts). Claude Code, Codex or any MCP
 * client sees the workspace's standard agents as tools, prompts and
 * resources:
 *
 *   tools      list_agents · get_agent_context · run_agent · get_run · list_runs
 *              list_approvals · decide_approval · submit_for_approval · log_run
 *              search_memory · remember · record_lesson
 *              get_daily_brief · write_daily_brief
 *   prompts    act_as(role)  — loads the role's context pack into the session
 *   resources  autonomous://agents · autonomous://agents/{role}/context · autonomous://brief/latest
 *
 * Every dependency is injected (McpDeps) so the server is testable with the
 * SDK's in-memory transport and so the route can wire the real DB in one place
 * (mcp-deps.ts). Nothing here publishes, sends or spends: approvals are the
 * only path to execution, exactly as in the dashboard.
 */

import { z } from "zod";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { Agent, Company } from "./types";
import type { ContextPack } from "./agent-context";
import type { RunAgentInput, RunAgentResult } from "./run-agent";
import type { AgentRun, AgentRunStatus, AgentRunTrigger } from "./agent-runs";
import type { Approval, ApprovalStatus } from "./approvals";
import type { MemoryHit, MemoryHitType } from "./memory";
import type { DailyBrief } from "./daily-brief";
import { findStandardAgent, listStandardRoles, specForAgentRole } from "./standard-agents";

export const MCP_SERVER_NAME = "autonomous";
export const MCP_SERVER_VERSION = "0.3.0";

export interface McpContext {
  companyId: string;
  /** Name of the API key that authenticated this session; recorded as the actor. */
  keyName: string;
  now?: () => Date;
}

export interface McpDeps {
  getCompany(id: string): Promise<Company | undefined>;
  listAgents(companyId: string): Promise<Agent[]>;
  loadPack(companyId: string, agent: Agent): Promise<ContextPack>;
  runAgent(input: RunAgentInput): Promise<RunAgentResult>;
  getRun(id: string): Promise<AgentRun | null>;
  listRuns(companyId: string, role: string | undefined, limit: number): Promise<AgentRun[]>;
  createRun(input: {
    companyId: string;
    agentRole: string;
    agentId?: string;
    triggeredBy: AgentRunTrigger;
    triggerDetail?: string;
    input: Record<string, unknown>;
  }): Promise<AgentRun | null>;
  completeRun(
    id: string,
    data: { status: AgentRunStatus; output?: Record<string, unknown>; summary?: string; errorDetail?: string }
  ): Promise<AgentRun | null>;
  listApprovals(companyId: string, opts: { status?: ApprovalStatus; limit?: number }): Promise<Approval[]>;
  getApproval(id: string): Promise<Approval | null>;
  decideApproval(input: {
    id: string;
    companyId: string;
    decision: "approved" | "rejected";
    note?: string;
    decidedBy: string;
    executable?: boolean;
  }): Promise<Approval | null>;
  hasExecutor(kind: string): boolean;
  publishApproval(approval: Approval): Promise<{ status: string; message: string } | null>;
  createApprovals(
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
  ): Promise<Approval[]>;
  writeLesson(
    companyId: string,
    record: {
      agentId: string;
      runId: string;
      taskDescription: string;
      outputAccepted: "approved" | "rejected" | "modified";
      modificationDetail?: string;
      selfCritique?: string;
    }
  ): Promise<void>;
  setMemory(agentId: string, key: string, value: string): Promise<void>;
  searchMemory(opts: { companyId: string; query?: string; types?: MemoryHitType[]; limit?: number }): Promise<MemoryHit[]>;
  getLatestBrief(companyId: string): Promise<DailyBrief | null>;
  getBriefForDate(companyId: string, forDate: string): Promise<DailyBrief | null>;
  generateDailyBrief(companyId: string, opts: { triggeredBy: "user" | "cron" }): Promise<DailyBrief | null>;
  deliverBriefTelegram(brief: DailyBrief): Promise<{ sent: number; chatIds: number[]; reason?: string }>;
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function ok(data: unknown): CallToolResult {
  return { content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] };
}

function fail(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

function hoursSince(d: Date | string, now: Date): number {
  return Math.max(0, Math.round((now.getTime() - new Date(d).getTime()) / 36e5));
}

function agentSummary(a: Agent) {
  const spec = specForAgentRole(a.role);
  let connectors: string[] = [];
  try {
    connectors = JSON.parse(a.connectors_json ?? "[]") as string[];
  } catch {
    connectors = [];
  }
  return {
    id: a.id,
    role: a.role,
    slug: spec?.slug ?? null,
    status: a.status,
    mandate: spec?.mandate ?? null,
    owns: spec?.owns ?? [],
    produces: spec?.produces ?? [],
    connectors,
  };
}

function approvalSummary(a: Approval, now: Date) {
  return {
    id: a.id,
    role: a.agentRole,
    kind: a.kind,
    title: a.title,
    body: a.body,
    status: a.status,
    waitingHours: a.status === "pending" ? hoursSince(a.createdAt, now) : undefined,
    decisionNote: a.decisionNote,
    publishStatus: a.publishStatus ?? undefined,
    publishUrl: (a.publishRef?.privateUrl as string | undefined) ?? undefined,
    publishError: a.publishError,
    runId: a.runId,
    createdAt: new Date(a.createdAt).toISOString(),
  };
}

function runSummary(r: AgentRun) {
  return {
    id: r.id,
    role: r.agentRole,
    status: r.status,
    triggeredBy: r.triggeredBy,
    triggerDetail: r.triggerDetail,
    summary: r.summary,
    model: r.modelUsed,
    startedAt: new Date(r.startedAt).toISOString(),
    completedAt: r.completedAt ? new Date(r.completedAt).toISOString() : undefined,
    error: r.errorDetail,
  };
}

function briefSummary(b: DailyBrief) {
  return {
    forDate: b.forDate,
    headline: b.headline,
    done: b.sections.done,
    next: b.sections.next,
    blocked: b.sections.blocked,
    needFromYou: b.sections.needFromYou,
    by: b.sections.by,
    text: b.bodyText,
    sentToTelegram: Boolean(b.telegramSentAt),
    writtenAt: new Date(b.createdAt).toISOString(),
  };
}

const ROLE_HELP = "Role label, slug or alias: ceo, marketing, sales, finance, supply (supply chain), ops (operations). The agent id also works.";

// ─── The server ────────────────────────────────────────────────────────────

export function createAutonomousMcpServer(ctx: McpContext, deps: McpDeps): McpServer {
  const now = ctx.now ?? (() => new Date());
  const actor = `mcp:${ctx.keyName}`;

  const server = new McpServer(
    { name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION },
    {
      instructions: [
        "The Autonomous: the AI operating system for a direct-to-consumer brand. This workspace has standard agents (CEO, Marketing, Sales, Finance, Supply chain, Operations) with the brand's own context, memory and connectors.",
        "To work as an agent here, call get_agent_context (or use the act_as prompt), do the work, then hand it back with submit_for_approval, log_run, remember and record_lesson.",
        "To have the platform run an agent on its own model, call run_agent. Several run_agent calls may run in parallel.",
        "Nothing is published, sent, spent or changed without the founder's approval. The approval queue is the only path to execution.",
      ].join(" "),
    }
  );

  // Resolve a role/slug/alias/id to the tenant's agent row.
  async function resolveAgent(roleOrId: string): Promise<{ agent: Agent } | { error: string }> {
    const agents = await deps.listAgents(ctx.companyId);
    const spec = findStandardAgent(roleOrId);
    const wanted = (spec?.role ?? roleOrId).trim().toLowerCase();
    const agent =
      agents.find((a) => a.id === roleOrId) ??
      agents.find((a) => a.role.trim().toLowerCase() === wanted) ??
      agents.find((a) => specForAgentRole(a.role)?.slug === spec?.slug && spec !== undefined);
    if (!agent) {
      const have = agents.map((a) => a.role).join(", ") || "none";
      return { error: `No "${roleOrId}" agent in this workspace. Agents here: ${have}. ${ROLE_HELP}` };
    }
    return { agent };
  }

  // ── list_agents ──────────────────────────────────────────────────────────
  server.registerTool(
    "list_agents",
    {
      title: "List the workspace's agents",
      description:
        "The standard agents in this workspace with their mandate, what they own and produce, and the connectors they use. Start here.",
      inputSchema: {},
    },
    async () => {
      const [company, agents, pending] = await Promise.all([
        deps.getCompany(ctx.companyId),
        deps.listAgents(ctx.companyId),
        deps.listApprovals(ctx.companyId, { status: "pending", limit: 200 }),
      ]);
      const pendingByRole = new Map<string, number>();
      for (const p of pending) pendingByRole.set(p.agentRole, (pendingByRole.get(p.agentRole) ?? 0) + 1);
      return ok({
        company: company ? { id: company.id, name: company.name, url: company.url, industry: company.industry } : { id: ctx.companyId },
        agents: agents.map((a) => ({ ...agentSummary(a), pendingApprovals: pendingByRole.get(a.role) ?? 0 })),
        standardRoles: listStandardRoles(),
        howTo: "get_agent_context({role}) to work as one here; run_agent({role, task}) to have the platform run it.",
      });
    }
  );

  // ── get_agent_context ────────────────────────────────────────────────────
  server.registerTool(
    "get_agent_context",
    {
      title: "Get an agent's context pack",
      description:
        "Everything needed to act as this agent: standard mandate and guardrails, the brand brief, memory, lessons, what is pending, recent runs, connectors, and how to hand work back. Returns Markdown.",
      inputSchema: { role: z.string().describe(ROLE_HELP) },
    },
    async ({ role }) => {
      const r = await resolveAgent(role);
      if ("error" in r) return fail(r.error);
      const pack = await deps.loadPack(ctx.companyId, r.agent);
      return ok(pack.markdown);
    }
  );

  // ── run_agent ────────────────────────────────────────────────────────────
  server.registerTool(
    "run_agent",
    {
      title: "Run an agent inside The Autonomous",
      description:
        "Runs the agent on the workspace's own model with its full context. Marketing drafts social posts; other roles return work items. Anything needing a decision becomes an approval for the founder. Returns the run id and what was created. Safe to call for several roles in parallel.",
      inputSchema: {
        role: z.string().describe(ROLE_HELP),
        task: z.string().max(2000).optional().describe("What to do. Defaults to the role's standard task."),
        count: z.number().int().min(1).max(10).optional().describe("Number of posts when drafting social content."),
      },
    },
    async ({ role, task, count }) => {
      const r = await resolveAgent(role);
      if ("error" in r) return fail(r.error);
      const result = await deps.runAgent({
        companyId: ctx.companyId,
        agent: r.agent,
        task,
        count,
        triggeredBy: "api",
        triggerDetail: `run_agent via MCP (${ctx.keyName})`,
      });
      if (result.status === "failed") return fail(`Run failed: ${result.error ?? "unknown error"} (runId ${result.runId ?? "none"})`);
      return ok({
        runId: result.runId,
        status: result.status,
        summary: result.summary,
        model: result.model,
        approvalsCreated: result.approvals,
        findings: result.findings,
        next: result.approvals.length
          ? "The founder decides these in the dashboard, or you can with decide_approval."
          : "Nothing needs a decision.",
      });
    }
  );

  // ── get_run / list_runs ──────────────────────────────────────────────────
  server.registerTool(
    "get_run",
    { title: "Get a run", description: "One agent run with its status, summary and output.", inputSchema: { runId: z.string() } },
    async ({ runId }) => {
      const run = await deps.getRun(runId);
      if (!run || run.companyId !== ctx.companyId) return fail("Run not found in this workspace.");
      return ok({ ...runSummary(run), input: run.input, output: run.output });
    }
  );

  server.registerTool(
    "list_runs",
    {
      title: "List recent runs",
      description: "Recent agent runs, newest first, optionally for one role.",
      inputSchema: {
        role: z.string().optional().describe(ROLE_HELP),
        limit: z.number().int().min(1).max(50).optional(),
      },
    },
    async ({ role, limit }) => {
      let roleLabel: string | undefined;
      if (role) {
        const r = await resolveAgent(role);
        if ("error" in r) return fail(r.error);
        roleLabel = r.agent.role;
      }
      const runs = await deps.listRuns(ctx.companyId, roleLabel, limit ?? 20);
      return ok(runs.map(runSummary));
    }
  );

  // ── approvals ────────────────────────────────────────────────────────────
  server.registerTool(
    "list_approvals",
    {
      title: "List approvals",
      description: "Items waiting for (or already given) the founder's decision, with publish results where the platform executed them.",
      inputSchema: {
        status: z.enum(["pending", "approved", "rejected"]).optional().describe("Default: pending."),
        role: z.string().optional().describe(ROLE_HELP),
        limit: z.number().int().min(1).max(100).optional(),
      },
    },
    async ({ status, role, limit }) => {
      let roleLabel: string | undefined;
      if (role) {
        const r = await resolveAgent(role);
        if ("error" in r) return fail(r.error);
        roleLabel = r.agent.role;
      }
      const items = await deps.listApprovals(ctx.companyId, { status: status ?? "pending", limit: limit ?? 50 });
      const t = now();
      return ok(items.filter((a) => !roleLabel || a.agentRole === roleLabel).map((a) => approvalSummary(a, t)));
    }
  );

  server.registerTool(
    "decide_approval",
    {
      title: "Decide an approval",
      description:
        "Record the founder's yes or no. Approving a social post pushes it to Typefully if connected. Every decision becomes a lesson for the agent. Only use this when the founder has actually decided.",
      inputSchema: {
        id: z.string(),
        decision: z.enum(["approved", "rejected"]),
        note: z.string().max(1000).optional().describe("Why, or what to change next time."),
      },
    },
    async ({ id, decision, note }) => {
      const approval = await deps.getApproval(id);
      if (!approval || approval.companyId !== ctx.companyId) return fail("Approval not found in this workspace.");
      if (approval.status !== "pending") return fail(`Already ${approval.status}.`);
      const updated = await deps.decideApproval({
        id,
        companyId: ctx.companyId,
        decision,
        note: note?.trim() || undefined,
        decidedBy: actor,
        executable: deps.hasExecutor(approval.kind),
      });
      if (!updated) return fail("Already decided.");
      const publish = decision === "approved" ? await deps.publishApproval(updated).catch(() => null) : null;
      if (approval.agentId) {
        await deps
          .writeLesson(ctx.companyId, {
            agentId: approval.agentId,
            runId: approval.runId ?? `apr_${id}`,
            taskDescription: `${approval.kind}: ${approval.title}`,
            outputAccepted: decision,
            modificationDetail: decision === "rejected" ? note ?? "Rejected by the founder" : note,
            selfCritique:
              decision === "approved"
                ? "The founder approved this as drafted. Keep this angle and tone."
                : "The founder rejected this. Avoid this angle or wording next time.",
          })
          .catch(() => {});
      }
      return ok({ approval: approvalSummary(updated, now()), publish });
    }
  );

  server.registerTool(
    "submit_for_approval",
    {
      title: "Submit work for the founder's approval",
      description:
        "File work you did here (as an agent) into the approval queue: a post, a proposal, a price, a purchase, a message, a question. It appears in the dashboard and the daily brief. Nothing executes until the founder approves. Approved social posts go to Typefully when connected (channel x or linkedin); Instagram is posted by hand.",
      inputSchema: {
        role: z.string().describe(ROLE_HELP),
        kind: z.enum(["proposal", "draft", "question", "social_post"]).describe("What kind of decision this is."),
        title: z.string().min(1).max(200),
        body: z.string().min(1).max(8000).describe("The full work product, plain text."),
        channel: z.enum(["x", "instagram", "linkedin"]).optional().describe("For social_post."),
        hashtags: z.array(z.string()).max(10).optional().describe("For social_post."),
        runId: z.string().optional().describe("From log_run, to tie the item to the work that produced it."),
        payload: z.record(z.string(), z.unknown()).optional(),
      },
    },
    async ({ role, kind, title, body, channel, hashtags, runId, payload }) => {
      const r = await resolveAgent(role);
      if ("error" in r) return fail(r.error);
      if (kind === "social_post" && !channel) return fail("social_post needs a channel: x, instagram or linkedin.");
      const [created] = await deps.createApprovals([
        {
          companyId: ctx.companyId,
          agentId: r.agent.id,
          agentRole: r.agent.role,
          runId,
          kind,
          title: title.trim(),
          body: body.trim(),
          payload: { ...(payload ?? {}), ...(kind === "social_post" ? { channel, hashtags: hashtags ?? [] } : {}), source: actor },
        },
      ]);
      if (!created) return fail("Could not create the approval (no database?).");
      return ok({ approval: approvalSummary(created, now()), next: "The founder decides it in Approvals. It is in tomorrow's brief." });
    }
  );

  // ── log_run ──────────────────────────────────────────────────────────────
  server.registerTool(
    "log_run",
    {
      title: "Record work done here",
      description:
        "Record a piece of work an agent completed in this session (Claude Code, Codex) so it shows in Recent runs and the daily brief. Returns a runId to attach to approvals and lessons.",
      inputSchema: {
        role: z.string().describe(ROLE_HELP),
        task: z.string().min(1).max(2000).describe("What was asked."),
        summary: z.string().min(1).max(500).describe("One or two lines on what was done."),
        status: z.enum(["completed", "awaiting_approval", "failed"]).optional().describe("Default completed."),
        details: z.string().max(8000).optional().describe("Longer notes, evidence, links."),
      },
    },
    async ({ role, task, summary, status, details }) => {
      const r = await resolveAgent(role);
      if ("error" in r) return fail(r.error);
      const run = await deps.createRun({
        companyId: ctx.companyId,
        agentRole: r.agent.role,
        agentId: r.agent.id,
        triggeredBy: "api",
        triggerDetail: `Logged from MCP (${ctx.keyName})`,
        input: { task, source: actor },
      });
      if (!run) return fail("Could not record the run (no database?).");
      const done = await deps.completeRun(run.id, {
        status: status ?? "completed",
        output: { summary, details: details ?? null, source: actor },
        summary,
      });
      return ok(runSummary(done ?? run));
    }
  );

  // ── memory + lessons ─────────────────────────────────────────────────────
  server.registerTool(
    "search_memory",
    {
      title: "Search the company's memory",
      description:
        "Read across agent memory, founder lessons, documents (vault), activity and the knowledge graph. Use it before assuming a fact about the brand.",
      inputSchema: {
        query: z.string().min(1).max(500),
        types: z.array(z.enum(["memory", "lesson", "vault", "activity", "graph"])).optional(),
        limit: z.number().int().min(1).max(50).optional(),
      },
    },
    async ({ query, types, limit }) => {
      const hits = await deps.searchMemory({ companyId: ctx.companyId, query, types, limit: limit ?? 20 });
      return ok(
        hits.map((h) => ({ type: h.type, title: h.title, body: h.body, at: h.createdAt, role: h.source.agentRole, doc: h.source.docTitle, score: h.score }))
      );
    }
  );

  server.registerTool(
    "remember",
    {
      title: "Remember a fact for an agent",
      description: "Store a durable key/value fact this agent should know next time (campaign status, a rule, a price). Overwrites the same key.",
      inputSchema: {
        role: z.string().describe(ROLE_HELP),
        key: z.string().min(1).max(100).describe("Short snake_case key, e.g. campaign, claim_rule."),
        value: z.string().min(1).max(2000),
      },
    },
    async ({ role, key, value }) => {
      const r = await resolveAgent(role);
      if ("error" in r) return fail(r.error);
      await deps.setMemory(r.agent.id, key.trim(), value.trim());
      return ok({ ok: true, role: r.agent.role, key: key.trim() });
    }
  );

  server.registerTool(
    "record_lesson",
    {
      title: "Record a lesson",
      description: "What the founder accepted, rejected or changed about a piece of work, so the agent's next run is better.",
      inputSchema: {
        role: z.string().describe(ROLE_HELP),
        task: z.string().min(1).max(500).describe("What the work was."),
        outcome: z.enum(["approved", "rejected", "modified"]),
        detail: z.string().max(2000).optional().describe("What was changed or why it was rejected."),
        runId: z.string().optional(),
      },
    },
    async ({ role, task, outcome, detail, runId }) => {
      const r = await resolveAgent(role);
      if ("error" in r) return fail(r.error);
      await deps.writeLesson(ctx.companyId, {
        agentId: r.agent.id,
        runId: runId ?? `mcp_${Date.now()}`,
        taskDescription: task.trim(),
        outputAccepted: outcome,
        modificationDetail: detail?.trim() || undefined,
        selfCritique: `Recorded via ${actor}`,
      });
      return ok({ ok: true, role: r.agent.role, outcome });
    }
  );

  // ── the brief ────────────────────────────────────────────────────────────
  server.registerTool(
    "get_daily_brief",
    {
      title: "Get the daily brief",
      description: "The CEO agent's brief: Done / Next / Blocked / Need from you / By. Latest by default, or a given date (YYYY-MM-DD).",
      inputSchema: { date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() },
    },
    async ({ date }) => {
      const brief = date ? await deps.getBriefForDate(ctx.companyId, date) : await deps.getLatestBrief(ctx.companyId);
      if (!brief) return ok({ brief: null, hint: "No brief yet. write_daily_brief() writes today's." });
      return ok(briefSummary(brief));
    }
  );

  server.registerTool(
    "write_daily_brief",
    {
      title: "Write today's brief now",
      description: "Have the CEO agent write (or rewrite) today's brief from the platform's records, and optionally send it to the founder's Telegram.",
      inputSchema: { deliver: z.boolean().optional().describe("Send to Telegram recipients. Default true.") },
    },
    async ({ deliver }) => {
      const brief = await deps.generateDailyBrief(ctx.companyId, { triggeredBy: "user" });
      if (!brief) return fail("Could not write the brief (no database?).");
      const delivery = deliver === false ? null : await deps.deliverBriefTelegram(brief).catch((e: unknown) => ({ sent: 0, chatIds: [], reason: e instanceof Error ? e.message : "delivery failed" }));
      return ok({ ...briefSummary(brief), delivery });
    }
  );

  // ── prompt: act_as ───────────────────────────────────────────────────────
  server.registerPrompt(
    "act_as",
    {
      title: "Act as one of the agents",
      description: "Load an agent's full context (mandate, brand brief, memory, lessons, what is pending) and work as that agent in this session.",
      argsSchema: { role: z.string().describe(ROLE_HELP) },
    },
    async ({ role }) => {
      const r = await resolveAgent(role);
      if ("error" in r) {
        return { messages: [{ role: "user", content: { type: "text", text: r.error } }] };
      }
      const pack = await deps.loadPack(ctx.companyId, r.agent);
      return {
        description: `Act as the ${r.agent.role} agent for ${pack.companyName}`,
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: [
                pack.markdown,
                "",
                "Acknowledge in one or two lines who you are and what is pending, then wait for the task. When you finish a piece of work, hand it back with the MCP tools above.",
              ].join("\n"),
            },
          },
        ],
      };
    }
  );

  // ── resources ────────────────────────────────────────────────────────────
  server.registerResource(
    "agents",
    "autonomous://agents",
    { title: "Agents", description: "The workspace's standard agents.", mimeType: "application/json" },
    async (uri) => {
      const agents = await deps.listAgents(ctx.companyId);
      return { contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(agents.map(agentSummary), null, 2) }] };
    }
  );

  server.registerResource(
    "agent-context",
    new ResourceTemplate("autonomous://agents/{role}/context", { list: undefined }),
    { title: "Agent context pack", description: "Markdown context pack for a role.", mimeType: "text/markdown" },
    async (uri, { role }) => {
      const r = await resolveAgent(String(role));
      if ("error" in r) return { contents: [{ uri: uri.href, mimeType: "text/plain", text: r.error }] };
      const pack = await deps.loadPack(ctx.companyId, r.agent);
      return { contents: [{ uri: uri.href, mimeType: "text/markdown", text: pack.markdown }] };
    }
  );

  server.registerResource(
    "brief-latest",
    "autonomous://brief/latest",
    { title: "Latest daily brief", description: "Done / Next / Blocked / Need from you / By.", mimeType: "text/plain" },
    async (uri) => {
      const brief = await deps.getLatestBrief(ctx.companyId);
      return { contents: [{ uri: uri.href, mimeType: "text/plain", text: brief?.bodyText ?? "No brief yet." }] };
    }
  );

  return server;
}
