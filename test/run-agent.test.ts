/**
 * The shared run path with fake deps: no DB, no model.
 */

import { describe, it, expect, vi } from "vitest";
import { buildWorkPrompt, isSocialDraftTask, parseWorkItems, runAgentJob, type RunAgentDeps } from "@/lib/run-agent";
import { buildContextPack } from "@/lib/agent-context";
import { findStandardAgent } from "@/lib/standard-agents";
import type { Agent } from "@/lib/types";

function agent(role: string, id = `ag_${role.toLowerCase()}`): Agent {
  return { id, company_id: "co_1", role, system_prompt: `You are the ${role} agent for SOMA.`, company_context: null, skills_json: null, connectors_json: null, status: "online", created_at: "2026-12-01" };
}

function deps(modelText: string): RunAgentDeps & { calls: Record<string, unknown[]> } {
  const calls: Record<string, unknown[]> = { createRun: [], completeRun: [], createApprovals: [], complete: [] };
  return {
    calls,
    loadPack: async (companyId, a) =>
      buildContextPack({
        company: { id: companyId, name: "Soma" },
        agent: { id: a.id, role: a.role, systemPrompt: a.system_prompt, companyContext: a.company_context },
        spec: findStandardAgent(a.role),
        memory: [],
        lessons: [],
        pendingApprovals: [],
        recentRuns: [],
        connectedServices: [],
        teammates: [],
      }),
    complete: vi.fn(async (_c, req) => {
      calls.complete.push(req);
      return { text: modelText, model: "test-model", provider: "anthropic", usage: { input_tokens: 10, output_tokens: 20 } };
    }),
    createRun: vi.fn(async (input) => {
      calls.createRun.push(input);
      return { id: "run_1" };
    }),
    completeRun: vi.fn(async (id, data) => {
      calls.completeRun.push({ id, ...data });
      return null;
    }),
    createApprovals: vi.fn(async (items: Parameters<RunAgentDeps["createApprovals"]>[0]) => {
      calls.createApprovals.push(items);
      return items.map((it, i) => ({ id: `apr_${i + 1}`, kind: it.kind, title: it.title }));
    }),
  };
}

describe("parseWorkItems", () => {
  it("parses clean JSON and defaults needs_approval by kind", () => {
    const b = parseWorkItems(
      JSON.stringify({
        summary: "Reconciled the week.",
        items: [
          { kind: "finding", title: "3 refunds not mirrored", body: "Orders #1 #2 #3", needs_approval: false },
          { kind: "proposal", title: "Release refunds", body: "Rs 417 total" },
          { kind: "bogus", title: "x", body: "y" },
        ],
      })
    );
    expect(b.summary).toBe("Reconciled the week.");
    expect(b.items.map((i) => [i.kind, i.needsApproval])).toEqual([
      ["finding", false],
      ["proposal", true],
      ["finding", false],
    ]);
  });
  it("tolerates fences and prose", () => {
    const b = parseWorkItems('Here:\n```json\n{"summary":"ok","items":[{"kind":"question","title":"Which GST rate?","body":"5% or 12%?"}]}\n```');
    expect(b.items[0]).toMatchObject({ kind: "question", needsApproval: true });
  });
  it("falls back to one finding for garbage", () => {
    const b = parseWorkItems("I could not do that.");
    expect(b.items).toHaveLength(1);
    expect(b.items[0]!.kind).toBe("finding");
    expect(b.items[0]!.needsApproval).toBe(false);
  });
  it("prompt asks for the JSON shape", () => {
    expect(buildWorkPrompt("Do X")).toContain('"needs_approval"');
    expect(buildWorkPrompt("Do X")).toContain("Task: Do X");
  });
});

describe("isSocialDraftTask", () => {
  const mk = findStandardAgent("marketing");
  it("is true for marketing by default and for post-like tasks", () => {
    expect(isSocialDraftTask(mk, undefined)).toBe(true);
    expect(isSocialDraftTask(mk, "Draft 5 Instagram captions")).toBe(true);
    expect(isSocialDraftTask(mk, "Write the launch email")).toBe(false);
    expect(isSocialDraftTask(findStandardAgent("finance"), "posts")).toBe(false);
  });
});

describe("runAgentJob", () => {
  it("marketing: social drafts become social_post approvals and the run awaits approval", async () => {
    const d = deps(
      JSON.stringify({
        summary: "Pre-order angle",
        posts: [
          { channel: "x", text: "Sunday Wit is coming.", hashtags: ["soma"] },
          { channel: "instagram", text: "Brewed bold.", hashtags: [] },
        ],
      })
    );
    const r = await runAgentJob({ companyId: "co_1", agent: agent("Marketing"), triggeredBy: "api", triggerDetail: "test" }, d);
    expect(r.status).toBe("awaiting_approval");
    expect(r.approvals.map((a) => a.kind)).toEqual(["social_post", "social_post"]);
    expect(r.approvals[0]!.title).toBe("X post 1 of 2");
    expect(r.model).toBe("test-model");
    const sys = (d.calls.complete[0] as { system: string }).system;
    expect(sys).toContain("# You are the Marketing agent for Soma");
    expect(sys).toContain("### Guardrails");
    expect((d.calls.createRun[0] as { input: { mode: string } }).input.mode).toBe("social_drafts");
    expect((d.calls.completeRun[0] as { status: string }).status).toBe("awaiting_approval");
  });

  it("finance: work items split into approvals and findings", async () => {
    const d = deps(
      JSON.stringify({
        summary: "Weekly cash review ready.",
        items: [
          { kind: "finding", title: "Cash Rs 4.2L", body: "As of Monday", needs_approval: false },
          { kind: "proposal", title: "Release 3 refunds", body: "Rs 417", needs_approval: true },
          { kind: "question", title: "GST rate for cans?", body: "5 or 12", needs_approval: true },
        ],
      })
    );
    const r = await runAgentJob({ companyId: "co_1", agent: agent("Finance"), task: "Prepare the cash review", triggeredBy: "user", triggerDetail: "test" }, d);
    expect(r.status).toBe("awaiting_approval");
    expect(r.approvals.map((a) => a.kind)).toEqual(["proposal", "question"]);
    expect(r.findings).toEqual([{ title: "Cash Rs 4.2L", body: "As of Monday" }]);
    expect(r.summary).toContain("2 for your decision, 1 finding");
    expect((d.calls.createRun[0] as { input: { mode: string } }).input.mode).toBe("work_items");
  });

  it("uses the role's default task when none is given", async () => {
    const d = deps('{"summary":"ok","items":[]}');
    const r = await runAgentJob({ companyId: "co_1", agent: agent("Supply chain"), triggeredBy: "api", triggerDetail: "test" }, d);
    expect(r.status).toBe("completed");
    expect((d.calls.createRun[0] as { input: { task: string } }).input.task).toContain("batch, inventory and delivery");
  });

  it("marks the run failed when the model throws", async () => {
    const d = deps("");
    d.complete = vi.fn(async () => {
      throw new Error("No model key");
    });
    const r = await runAgentJob({ companyId: "co_1", agent: agent("Sales"), triggeredBy: "api", triggerDetail: "test" }, d);
    expect(r.status).toBe("failed");
    expect(r.error).toBe("No model key");
    expect((d.calls.completeRun[0] as { status: string }).status).toBe("failed");
  });
});
