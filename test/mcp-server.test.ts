/**
 * The MCP server end to end over the SDK's in-memory transport, with fake deps.
 */

import { describe, it, expect, beforeEach } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createAutonomousMcpServer, type McpDeps } from "@/lib/mcp-server";
import { buildContextPack } from "@/lib/agent-context";
import { findStandardAgent } from "@/lib/standard-agents";
import type { Agent } from "@/lib/types";
import type { Approval } from "@/lib/approvals";
import type { AgentRun } from "@/lib/agent-runs";

const COMPANY = { id: "co_1", user_id: "u1", name: "Soma", url: "https://getsoma.store", industry: "Beverages", description: null, stage: null, analysis_json: null, created_at: "2026-12-01" };

function agent(role: string, id: string): Agent {
  return { id, company_id: "co_1", role, system_prompt: `You are the ${role} agent for SOMA.`, company_context: "Non-alcoholic craft beer.", skills_json: null, connectors_json: '["typefully"]', status: "online", created_at: "2026-12-01" };
}
const AGENTS = [agent("CEO", "ag_ceo"), agent("Marketing", "ag_mkt"), agent("Finance", "ag_fin"), agent("Supply chain", "ag_sup")];

interface State {
  approvals: Approval[];
  runs: AgentRun[];
  lessons: unknown[];
  memory: Array<{ agentId: string; key: string; value: string }>;
  published: string[];
}

function makeDeps(state: State): McpDeps {
  let n = 0;
  return {
    getCompany: async () => COMPANY,
    listAgents: async () => AGENTS,
    loadPack: async (companyId, a) =>
      buildContextPack({
        company: COMPANY,
        agent: { id: a.id, role: a.role, systemPrompt: a.system_prompt, companyContext: a.company_context },
        spec: findStandardAgent(a.role),
        memory: state.memory.filter((m) => m.agentId === a.id),
        lessons: [],
        pendingApprovals: state.approvals.filter((x) => x.status === "pending" && x.agentRole === a.role).map((x) => ({ id: x.id, kind: x.kind, title: x.title, ageHours: 1 })),
        recentRuns: [],
        connectedServices: ["typefully"],
        teammates: AGENTS.map((t) => ({ role: t.role })),
      }),
    runAgent: async (input) => ({
      runId: "run_platform",
      status: "awaiting_approval",
      summary: `ran ${input.agent.role}: ${input.task ?? "(default)"}`,
      model: "test-model",
      approvals: [{ id: "apr_p1", kind: "social_post", title: "X post 1 of 1" }],
      findings: [],
    }),
    getRun: async (id) => state.runs.find((r) => r.id === id) ?? null,
    listRuns: async (_c, role, limit) => state.runs.filter((r) => !role || r.agentRole === role).slice(0, limit),
    createRun: async (input) => {
      const run: AgentRun = { id: `run_${++n}`, companyId: input.companyId, agentRole: input.agentRole, agentId: input.agentId, triggeredBy: input.triggeredBy, triggerDetail: input.triggerDetail, input: input.input, status: "running", startedAt: new Date() };
      state.runs.push(run);
      return run;
    },
    completeRun: async (id, data) => {
      const run = state.runs.find((r) => r.id === id)!;
      Object.assign(run, { status: data.status, output: data.output, summary: data.summary, completedAt: new Date() });
      return run;
    },
    listApprovals: async (_c, opts) => state.approvals.filter((a) => !opts.status || a.status === opts.status),
    getApproval: async (id) => state.approvals.find((a) => a.id === id) ?? null,
    decideApproval: async (input) => {
      const a = state.approvals.find((x) => x.id === input.id && x.status === "pending");
      if (!a) return null;
      Object.assign(a, { status: input.decision, decisionNote: input.note, decidedBy: input.decidedBy, decidedAt: new Date(), publishStatus: input.executable && input.decision === "approved" ? "pending" : undefined });
      return a;
    },
    hasExecutor: (kind) => kind === "social_post",
    publishApproval: async (a) => {
      state.published.push(a.id);
      return { status: "published", message: "Saved as a Typefully draft" };
    },
    createApprovals: async (items) =>
      items.map((it) => {
        const a: Approval = { id: `apr_${++n}`, companyId: it.companyId, agentId: it.agentId, agentRole: it.agentRole, runId: it.runId, kind: it.kind, title: it.title, body: it.body, payload: it.payload, status: "pending", createdAt: new Date() };
        state.approvals.push(a);
        return a;
      }),
    writeLesson: async (_c, record) => {
      state.lessons.push(record);
    },
    setMemory: async (agentId, key, value) => {
      state.memory.push({ agentId, key, value });
    },
    searchMemory: async (opts) => [{ type: "memory", title: "Marketing: claim_rule", body: `hit for ${opts.query}`, createdAt: "2026-12-01T00:00:00Z", source: { agentRole: "Marketing" } }],
    getLatestBrief: async () => null,
    getBriefForDate: async () => null,
    generateDailyBrief: async () => ({
      id: "brief_1",
      companyId: "co_1",
      forDate: "2026-12-03",
      headline: "One draft waits.",
      sections: { done: ["Drafted 5 posts."], next: [], blocked: [], needFromYou: ["Decide on post 2."], by: [] },
      bodyText: "Soma · Daily brief · ...",
      llmRan: false,
      createdAt: new Date(),
    }),
    deliverBriefTelegram: async () => ({ sent: 1, chatIds: [42] }),
  };
}

async function connect(state: State) {
  const server = createAutonomousMcpServer({ companyId: "co_1", keyName: "Claude Code" }, makeDeps(state));
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "test", version: "0" });
  await client.connect(clientTransport);
  return { client, server };
}

function text(result: unknown): string {
  const c = ((result as { content?: Array<{ type: string; text: string }> }).content ?? [])[0];
  return c?.text ?? "";
}

describe("autonomous MCP server", () => {
  let state: State;
  beforeEach(() => {
    state = { approvals: [], runs: [], lessons: [], memory: [], published: [] };
  });

  it("lists the tools, the act_as prompt and the resources", async () => {
    const { client } = await connect(state);
    const tools = (await client.listTools()).tools.map((t) => t.name).sort();
    expect(tools).toEqual(
      [
        "decide_approval", "get_agent_context", "get_daily_brief", "get_run", "list_agents", "list_approvals", "list_runs",
        "log_run", "record_lesson", "remember", "run_agent", "search_memory", "submit_for_approval", "write_daily_brief",
      ].sort()
    );
    expect((await client.listPrompts()).prompts.map((p) => p.name)).toEqual(["act_as"]);
    expect((await client.listResources()).resources.map((r) => r.uri).sort()).toEqual(["autonomous://agents", "autonomous://brief/latest"]);
    expect((await client.listResourceTemplates()).resourceTemplates[0]!.uriTemplate).toBe("autonomous://agents/{role}/context");
  });

  it("list_agents returns the roster with standard mandates", async () => {
    const { client } = await connect(state);
    const out = JSON.parse(text(await client.callTool({ name: "list_agents", arguments: {} })));
    expect(out.company.name).toBe("Soma");
    expect(out.agents).toHaveLength(4);
    expect(out.agents.find((a: { role: string }) => a.role === "Supply chain").slug).toBe("supply");
    expect(out.agents[1].mandate).toMatch(/Grow demand/);
    expect(out.standardRoles).toHaveLength(6);
  });

  it("get_agent_context resolves aliases and returns the pack; unknown roles error", async () => {
    const { client } = await connect(state);
    const md = text(await client.callTool({ name: "get_agent_context", arguments: { role: "supply" } }));
    expect(md).toContain("# You are the Supply chain agent for Soma");
    const bad = await client.callTool({ name: "get_agent_context", arguments: { role: "legal" } });
    expect(bad.isError).toBe(true);
    expect(text(bad)).toContain('No "legal" agent');
    expect(text(bad)).toContain("CEO, Marketing, Finance, Supply chain");
  });

  it("act_as prompt loads the context pack as the first user message", async () => {
    const { client } = await connect(state);
    const p = await client.getPrompt({ name: "act_as", arguments: { role: "marketing" } });
    expect(p.description).toBe("Act as the Marketing agent for Soma");
    const msg = p.messages[0]!.content as { type: string; text: string };
    expect(msg.text).toContain("### Guardrails");
    expect(msg.text).toContain("Acknowledge in one or two lines");
  });

  it("the external loop: log_run → submit_for_approval → decide_approval publishes and writes a lesson", async () => {
    const { client } = await connect(state);
    const run = JSON.parse(text(await client.callTool({ name: "log_run", arguments: { role: "marketing", task: "Draft the launch post", summary: "Drafted 1 X post locally" } })));
    expect(run.id).toBe("run_1");
    expect(run.status).toBe("completed");
    expect(run.triggerDetail).toBe("Logged from MCP (Claude Code)");

    const sub = JSON.parse(
      text(await client.callTool({ name: "submit_for_approval", arguments: { role: "Marketing", kind: "social_post", title: "X launch post", body: "Sunday Wit lands this month.", channel: "x", hashtags: ["soma"], runId: run.id } }))
    );
    expect(sub.approval.status).toBe("pending");
    expect(state.approvals[0]!.payload).toMatchObject({ channel: "x", hashtags: ["soma"], source: "mcp:Claude Code" });
    expect(state.approvals[0]!.runId).toBe("run_1");

    const missing = await client.callTool({ name: "submit_for_approval", arguments: { role: "marketing", kind: "social_post", title: "t", body: "b" } });
    expect(missing.isError).toBe(true);

    const pending = JSON.parse(text(await client.callTool({ name: "list_approvals", arguments: {} })));
    expect(pending).toHaveLength(1);
    expect(pending[0].waitingHours).toBe(0);

    const decided = JSON.parse(text(await client.callTool({ name: "decide_approval", arguments: { id: sub.approval.id, decision: "approved", note: "Good" } })));
    expect(decided.approval.status).toBe("approved");
    expect(decided.publish).toEqual({ status: "published", message: "Saved as a Typefully draft" });
    expect(state.published).toEqual([sub.approval.id]);
    expect(state.lessons).toHaveLength(1);
    expect(state.lessons[0]).toMatchObject({ agentId: "ag_mkt", runId: "run_1", outputAccepted: "approved" });
    expect(state.approvals[0]!.decidedBy).toBe("mcp:Claude Code");

    const again = await client.callTool({ name: "decide_approval", arguments: { id: sub.approval.id, decision: "rejected" } });
    expect(again.isError).toBe(true);
    expect(text(again)).toBe("Already approved.");
  });

  it("run_agent runs inside the platform and reports what it created", async () => {
    const { client } = await connect(state);
    const out = JSON.parse(text(await client.callTool({ name: "run_agent", arguments: { role: "finance", task: "Cash review" } })));
    expect(out.runId).toBe("run_platform");
    expect(out.summary).toBe("ran Finance: Cash review");
    expect(out.approvalsCreated).toHaveLength(1);
  });

  it("remember, record_lesson and search_memory touch the agent's brain", async () => {
    const { client } = await connect(state);
    await client.callTool({ name: "remember", arguments: { role: "ops", key: "release_gate", value: "No Friday deploys." } });
    expect(state.memory).toEqual([]); // no ops agent in this workspace → error, nothing stored
    const rem = JSON.parse(text(await client.callTool({ name: "remember", arguments: { role: "marketing", key: "campaign", value: "Pre-orders open." } })));
    expect(rem.ok).toBe(true);
    expect(state.memory).toEqual([{ agentId: "ag_mkt", key: "campaign", value: "Pre-orders open." }]);
    const ctx = text(await client.callTool({ name: "get_agent_context", arguments: { role: "marketing" } }));
    expect(ctx).toContain("- campaign: Pre-orders open.");

    const les = JSON.parse(text(await client.callTool({ name: "record_lesson", arguments: { role: "finance", task: "Cash review", outcome: "modified", detail: "Add GST line" } })));
    expect(les.ok).toBe(true);
    expect(state.lessons[0]).toMatchObject({ agentId: "ag_fin", outputAccepted: "modified", modificationDetail: "Add GST line" });

    const hits = JSON.parse(text(await client.callTool({ name: "search_memory", arguments: { query: "claim" } })));
    expect(hits[0]).toMatchObject({ type: "memory", role: "Marketing" });
  });

  it("get_run refuses runs from another workspace", async () => {
    state.runs.push({ id: "run_x", companyId: "co_other", agentRole: "Finance", triggeredBy: "user", input: {}, status: "completed", startedAt: new Date() });
    const { client } = await connect(state);
    const r = await client.callTool({ name: "get_run", arguments: { runId: "run_x" } });
    expect(r.isError).toBe(true);
  });

  it("the brief: none yet, then write it and deliver", async () => {
    const { client } = await connect(state);
    const none = JSON.parse(text(await client.callTool({ name: "get_daily_brief", arguments: {} })));
    expect(none.brief).toBeNull();
    const written = JSON.parse(text(await client.callTool({ name: "write_daily_brief", arguments: {} })));
    expect(written.headline).toBe("One draft waits.");
    expect(written.needFromYou).toEqual(["Decide on post 2."]);
    expect(written.delivery).toEqual({ sent: 1, chatIds: [42] });
    const res = await client.readResource({ uri: "autonomous://brief/latest" });
    expect((res.contents[0] as { text: string }).text).toBe("No brief yet.");
  });

  it("resources: roster JSON and per-role context", async () => {
    const { client } = await connect(state);
    const roster = await client.readResource({ uri: "autonomous://agents" });
    expect(JSON.parse((roster.contents[0] as { text: string }).text)).toHaveLength(4);
    const ctx = await client.readResource({ uri: "autonomous://agents/finance/context" });
    expect((ctx.contents[0] as { text: string }).text).toContain("# You are the Finance agent for Soma");
  });
});
